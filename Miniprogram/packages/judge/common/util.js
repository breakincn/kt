const ui = require('../../../utils/ui')
const format = require('../../../utils/format')

function isLandscape() {
  let info
  try {
    info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
  } catch (e) {
    info = { windowWidth: 1024, windowHeight: 768 }
  }
  return info.windowWidth > info.windowHeight
}

function watchOrientation(page) {
  const apply = function () {
    const landscape = isLandscape()
    if (page.data.landscape !== landscape) page.setData({ landscape: landscape })
  }
  apply()
  const handler = function () {
    apply()
  }
  if (wx.onWindowResize) {
    wx.onWindowResize(handler)
    page.__orientationHandler = handler
  }
}

function unwatchOrientation(page) {
  if (page.__orientationHandler && wx.offWindowResize) {
    wx.offWindowResize(page.__orientationHandler)
  }
  page.__orientationHandler = null
}

function formatDateTime(value) {
  if (!value) return ''
  const date = value instanceof Date ? value : new Date(value)
  if (isNaN(date.getTime())) return ''
  const pad = function (n) {
    return n < 10 ? '0' + n : String(n)
  }
  return (
    date.getMonth() +
    1 +
    '-' +
    pad(date.getDate()) +
    ' ' +
    pad(date.getHours()) +
    ':' +
    pad(date.getMinutes())
  )
}

function fixed(value, decimals) {
  const num = Number(value || 0)
  const digits = Number.isInteger(decimals) ? decimals : 2
  return num.toFixed(digits)
}

function tickToNumber(tick, scale) {
  return Number(((Number(tick) || 0) / (Number(scale) || 1)).toFixed(4))
}

function modeLabel(mode) {
  if (mode === 'audition') return '海选评分'
  if (mode === 'versus') return '红蓝对战'
  if (mode === 'vote') return '胜负投票'
  return '执裁'
}

function deductionLabel(level) {
  if (level === 'mild') return '轻微'
  if (level === 'moderate') return '中等'
  if (level === 'severe') return '严重'
  return '无'
}

function ruleSummary(rule) {
  if (!rule) return ''
  if (rule.mode === 'vote') return '每位裁判一票，多数胜；并列须裁判长裁决'
  const names = (rule.dimensions || []).map(function (d) {
    return d.name
  })
  if (rule.mode === 'audition') {
    const first = (rule.dimensions || [])[0] || {}
    const min = tickToNumber(first.minTick, rule.scale)
    const max = tickToNumber(first.maxTick, rule.scale)
    return names.join(' / ') + ' · ' + min + '–' + max + ' 分'
  }
  const scale = Number(rule.scale) || 10
  const first = (rule.dimensions || [])[0] || {}
  const bound = tickToNumber(first.maxTick, scale)
  const ded = rule.deductions || {}
  return (
    names.join(' / ') +
    ' · 每维 -' +
    bound +
    ' 至 +' +
    bound +
    ' · 扣分 ' +
    tickToNumber(ded.mildTick, scale) +
    '/' +
    tickToNumber(ded.moderateTick, scale) +
    '/' +
    tickToNumber(ded.severeTick, scale)
  )
}

function taskStateLabel(state) {
  const map = {
    pending: '待评分',
    returned: '已退回',
    submitted: '已提交',
    confirmed: '结果已确认',
    locked: '已锁定',
    absent: '已记缺席'
  }
  return map[state] || state || '待处理'
}

function sideLabel(side) {
  if (side === 'red') return '红方'
  if (side === 'blue') return '蓝方'
  return ''
}

function idempotencyKey(prefix) {
  return (
    (prefix || 'card') +
    '-' +
    Date.now().toString(36) +
    '-' +
    Math.random().toString(36).slice(2, 10)
  )
}

function backOr(path) {
  const pages = getCurrentPages()
  if (pages.length > 1) {
    wx.navigateBack({ delta: 1 })
  } else if (path) {
    wx.reLaunch({ url: path })
  } else {
    wx.reLaunch({ url: '/packages/judge/pages/workbench/workbench' })
  }
}

function showError(err) {
  ui.toast((err && err.message) || '操作失败，请稍后重试')
  if (err && err.needLogin) {
    setTimeout(function () {
      wx.reLaunch({ url: '/pages/login/login' })
    }, 600)
  }
}

function promptReason(title, placeholder) {
  return new Promise(function (resolve) {
    wx.showModal({
      title: title || '填写原因',
      editable: true,
      placeholderText: placeholder || '请输入原因',
      confirmText: '确定',
      cancelText: '取消',
      success: function (res) {
        if (!res.confirm) {
          resolve(null)
          return
        }
        resolve(String(res.content || '').trim())
      },
      fail: function () {
        resolve(null)
      }
    })
  })
}

function errorText(err) {
  return format.mapServerMessage((err && err.message) || '操作失败，请稍后重试')
}

module.exports = {
  isLandscape,
  watchOrientation,
  unwatchOrientation,
  formatDateTime,
  fixed,
  tickToNumber,
  modeLabel,
  deductionLabel,
  ruleSummary,
  taskStateLabel,
  sideLabel,
  idempotencyKey,
  backOr,
  showError,
  errorText,
  promptReason
}
