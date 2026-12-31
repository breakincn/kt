// 列表类公开数据的本地缓存（stale-while-revalidate）
// 赛季 / 赛事是低频变更的公开数据，没必要每次进页面都等一次网络往返。
// 先用缓存秒开首屏，再后台静默刷新；网络失败时保留旧内容，不把已有列表换成报错页。

const PREFIX = 'tb_cache_'

// 缓存视为「新鲜」的时长：在此期间内不再重复拉取
const DEFAULT_TTL = 60 * 1000
// 缓存可用的最长时长：超过就丢弃，避免展示太久远的数据
const DEFAULT_MAX_AGE = 24 * 60 * 60 * 1000

const KEYS = {
  seasons: 'seasons',
  matches: 'matches'
}

function storageKey(name) {
  return PREFIX + name
}

function read(name) {
  try {
    const raw = wx.getStorageSync(storageKey(name))
    if (!raw || typeof raw !== 'object') return null
    if (typeof raw.savedAt !== 'number') return null
    return raw
  } catch (e) {
    return null
  }
}

function set(name, data) {
  try {
    wx.setStorageSync(storageKey(name), { savedAt: Date.now(), data: data })
    return true
  } catch (e) {
    // 存储写满或被禁用时忽略，缓存只是加速手段
    return false
  }
}

/**
 * 读取缓存。
 * @returns {{data: any, age: number, fresh: boolean} | null} 无可用缓存时返回 null
 */
function get(name, options) {
  const entry = read(name)
  if (!entry) return null
  // 注意不能写成 `options.ttl || DEFAULT_TTL`：ttl 为 0 表示「永远视为过期」，会被当成假值吞掉
  const hasTtl = options && typeof options.ttl === 'number'
  const hasMaxAge = options && typeof options.maxAge === 'number'
  const ttl = hasTtl ? options.ttl : DEFAULT_TTL
  const maxAge = hasMaxAge ? options.maxAge : DEFAULT_MAX_AGE
  const age = Date.now() - entry.savedAt
  if (age < 0 || age > maxAge) {
    remove(name)
    return null
  }
  return { data: entry.data, age: age, fresh: age <= ttl }
}

function remove(name) {
  try {
    wx.removeStorageSync(storageKey(name))
  } catch (e) {
    // ignore
  }
}

function clear() {
  const names = Object.keys(KEYS)
  for (let i = 0; i < names.length; i++) {
    remove(KEYS[names[i]])
  }
}

module.exports = {
  KEYS,
  DEFAULT_TTL,
  DEFAULT_MAX_AGE,
  get,
  set,
  remove,
  clear
}
