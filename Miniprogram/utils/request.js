const config = require('./config')
const session = require('./session')

const TOKEN_ERROR_CODES = [
  '000_001_001_003', // access token 不在请求头
  '000_001_001_004', // access token 不在缓存（已过期/已登出）
  '000_001_001_005' // access token 解析失败
]

// wx.cloud.callContainer 超时上限为 15000ms
const CLOUD_TIMEOUT = 15000
// 兜底超时比底层超时多 2 秒，保证 promise 一定会 settle，不会让页面永久停在「正在加载」
const WATCHDOG_MARGIN = 2000

let refreshingTask = null

// 同一时刻相同的 GET 请求只发一次，避免页面多处同时拉同一份列表
const inflight = {}

function networkMessage(err) {
  const msg = (err && err.errMsg) || ''
  if (msg.indexOf('domain list') >= 0 || msg.indexOf('not in domain') >= 0) {
    return '请求域名未配置，请在小程序后台加入合法域名'
  }
  if (msg.indexOf('timeout') >= 0) {
    return '请求超时，请检查网络后重试'
  }
  if (msg.indexOf('abort') >= 0) {
    return '请求已取消'
  }
  return '网络异常，请检查网络或服务器地址'
}

function cloudMessage(err) {
  const raw = (err && (err.errMsg || err.message)) || ''
  if (raw.indexOf("Cloud API isn't enabled") >= 0 || raw.indexOf('not enabled') >= 0) {
    return '微信云托管能力未初始化，请升级微信/基础库后重试'
  }
  if (raw.indexOf('timeout') >= 0) {
    return '云托管请求超时，请稍后重试'
  }
  const detail = raw.replace(/^cloud\.callContainer:fail\s*/i, '').slice(0, 80)
  return '云托管调用失败，请确认服务名（' + config.getCloudService() + '）已部署' + (detail ? '：' + detail : '')
}

function parseError(statusCode, data, fallbackMessage) {
  let message = fallbackMessage || '请求失败，请稍后重试'
  let businessCode = ''
  if (data && typeof data === 'object') {
    businessCode = data.businessCode || ''
    if (Array.isArray(data.message)) {
      const text = data.message.filter(Boolean).join('；')
      if (text) message = text
    } else if (typeof data.message === 'string' && data.message) {
      message = data.message
    }
  } else if (typeof data === 'string' && data && data.length <= 120) {
    message = data
  }
  return {
    statusCode: statusCode || 0,
    businessCode: businessCode,
    message: message,
    raw: data
  }
}

// 直连 HTTP（备用方案 / 本地调试）
function httpRequest(options) {
  return new Promise((resolve, reject) => {
    const timeout = options.timeout || 20000
    let settled = false
    // 兜底：底层回调丢失时也要结束等待
    const watchdog = setTimeout(function () {
      if (settled) return
      settled = true
      reject({
        statusCode: 0,
        businessCode: 'NETWORK_ERROR',
        message: '请求超时，请检查网络后重试',
        raw: { errMsg: 'request:fail timeout (watchdog)' }
      })
    }, timeout + WATCHDOG_MARGIN)

    wx.request({
      url: config.getBaseUrl() + options.path,
      method: options.method || 'GET',
      data: options.data,
      header: options.header || {},
      timeout: timeout,
      success: function (res) {
        if (settled) return
        settled = true
        clearTimeout(watchdog)
        resolve({ statusCode: res.statusCode, data: res.data })
      },
      fail: function (err) {
        if (settled) return
        settled = true
        clearTimeout(watchdog)
        reject({
          statusCode: 0,
          businessCode: 'NETWORK_ERROR',
          message: networkMessage(err),
          raw: err
        })
      }
    })
  })
}

// 微信云托管内网链路（callContainer）：不走公网、不需要配置 request 合法域名
function cloudRequest(options) {
  return new Promise((resolve, reject) => {
    if (!wx.cloud || typeof wx.cloud.callContainer !== 'function') {
      reject({
        statusCode: 0,
        businessCode: 'CLOUD_UNAVAILABLE',
        message: '当前微信基础库不支持云托管调用，请升级微信或基础库到 2.23.0 以上'
      })
      return
    }
    const header = Object.assign({}, options.header || {}, {
      'X-WX-SERVICE': config.getCloudService()
    })
    // callContainer 超时上限 15000ms，超出会被底层截断
    const timeout = Math.min(options.timeout || CLOUD_TIMEOUT, CLOUD_TIMEOUT)
    let settled = false
    // 兜底：callContainer 偶尔既不 success 也不 fail，页面会永久停在「正在加载」
    const watchdog = setTimeout(function () {
      if (settled) return
      settled = true
      reject({
        statusCode: 0,
        businessCode: 'CLOUD_RUN_ERROR',
        message: '云托管请求超时，请稍后重试',
        raw: { errMsg: 'cloud.callContainer:fail timeout (watchdog)' }
      })
    }, timeout + WATCHDOG_MARGIN)

    wx.cloud.callContainer({
      config: { env: config.getCloudEnv() },
      path: config.CLOUD_RUN.apiPrefix + options.path,
      method: options.method || 'GET',
      data: options.data,
      header: header,
      timeout: timeout,
      dataType: 'json',
      success: function (res) {
        if (settled) return
        settled = true
        clearTimeout(watchdog)
        resolve({ statusCode: res.statusCode, data: res.data })
      },
      fail: function (err) {
        if (settled) return
        settled = true
        clearTimeout(watchdog)
        reject({
          statusCode: 0,
          businessCode: 'CLOUD_RUN_ERROR',
          message: cloudMessage(err),
          raw: err
        })
      }
    })
  })
}

function transportRequest(options) {
  if (config.getTransport() === config.TRANSPORT_CLOUD_RUN) {
    return cloudRequest(options)
  }
  return httpRequest(options)
}

function isSuccess(statusCode) {
  return statusCode >= 200 && statusCode < 300
}

function refreshAccessToken(oldSession) {
  if (!oldSession || !oldSession.accessToken) return Promise.resolve(false)
  if (refreshingTask) return refreshingTask
  refreshingTask = transportRequest({
    path: '/refresh-access-token',
    method: 'POST',
    data: { oldAccessToken: oldSession.accessToken },
    header: { 'Content-Type': 'application/json', 'Accept-Language': 'zh' }
  })
    .then((res) => {
      if (isSuccess(res.statusCode) && typeof res.data === 'string' && res.data) {
        session.updateSession({ accessToken: res.data })
        return true
      }
      return false
    })
    .catch(() => false)
    .then((ok) => {
      refreshingTask = null
      if (!ok) {
        session.clearSession()
      }
      return ok
    })
  return refreshingTask
}

async function request(options) {
  const method = options.method || 'GET'
  // 公开的 GET 列表做并发去重：同一路径+参数同时只有一个请求在飞
  const dedupeKey =
    method === 'GET' && options.dedupe !== false
      ? method + ' ' + options.url + ' ' + JSON.stringify(options.data || null)
      : ''
  if (dedupeKey && inflight[dedupeKey]) {
    return inflight[dedupeKey]
  }

  const task = doRequest(options).then(
    (value) => {
      if (dedupeKey) delete inflight[dedupeKey]
      return value
    },
    (error) => {
      if (dedupeKey) delete inflight[dedupeKey]
      throw error
    }
  )
  if (dedupeKey) inflight[dedupeKey] = task
  return task
}

async function doRequest(options) {
  const auth = options.auth !== false
  const current = session.getSession()
  const token = current ? current.accessToken : ''

  function buildHeader(tk) {
    const header = {
      'Content-Type': 'application/json',
      'Accept-Language': 'zh'
    }
    if (auth && tk) {
      header.Authorization = 'Bearer ' + tk
    }
    return header
  }

  function send(tk) {
    return transportRequest({
      path: options.url,
      method: options.method || 'GET',
      data: options.data,
      header: buildHeader(tk),
      timeout: options.timeout || CLOUD_TIMEOUT
    })
  }

  let res
  try {
    res = await send(token)
  } catch (err) {
    if (!err || typeof err !== 'object') {
      throw { statusCode: 0, businessCode: 'UNKNOWN_ERROR', message: '请求失败，请稍后重试' }
    }
    if (TOKEN_ERROR_CODES.indexOf(err.businessCode) >= 0) {
      err.needLogin = true
    }
    throw err
  }

  if (isSuccess(res.statusCode)) {
    return res.data === '' ? null : res.data
  }

  let err = parseError(res.statusCode, res.data, '请求失败')
  if (auth && options.retry !== false && TOKEN_ERROR_CODES.indexOf(err.businessCode) >= 0) {
    const refreshed = await refreshAccessToken(current)
    if (refreshed) {
      const nextSession = session.getSession()
      const retryRes = await send(nextSession ? nextSession.accessToken : '')
      if (isSuccess(retryRes.statusCode)) {
        return retryRes.data === '' ? null : retryRes.data
      }
      err = parseError(retryRes.statusCode, retryRes.data, '请求失败')
    }
    if (TOKEN_ERROR_CODES.indexOf(err.businessCode) >= 0) {
      err.needLogin = true
    }
  }
  throw err
}

function get(url, data, options) {
  return request(Object.assign({ url: url, method: 'GET', data: data }, options || {}))
}

function post(url, data, options) {
  return request(Object.assign({ url: url, method: 'POST', data: data }, options || {}))
}

function patch(url, data, options) {
  return request(Object.assign({ url: url, method: 'PATCH', data: data }, options || {}))
}

function del(url, data, options) {
  return request(Object.assign({ url: url, method: 'DELETE', data: data }, options || {}))
}

module.exports = {
  request,
  get,
  post,
  patch,
  del,
  parseError,
  TOKEN_ERROR_CODES
}
