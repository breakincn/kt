const test = require('node:test')
const assert = require('node:assert/strict')

// ---- 模拟小程序运行环境 ----
function freshEnv() {
  const store = {}
  global.wx = {
    getStorageSync: (k) => (k in store ? store[k] : ''),
    setStorageSync: (k, v) => {
      store[k] = v
    },
    removeStorageSync: (k) => {
      delete store[k]
    },
    stopPullDownRefresh: () => {}
  }
  delete require.cache[require.resolve('../utils/cache')]
  return { store, cache: require('../utils/cache') }
}

test('cache: 写入后可读，且标记为新鲜', () => {
  const { cache } = freshEnv()
  assert.equal(cache.get(cache.KEYS.seasons), null)
  cache.set(cache.KEYS.seasons, [{ id: 's1' }])
  const hit = cache.get(cache.KEYS.seasons)
  assert.deepEqual(hit.data, [{ id: 's1' }])
  assert.equal(hit.fresh, true)
})

test('cache: 超过 TTL 变为不新鲜，但仍在可用期内', () => {
  const { store, cache } = freshEnv()
  // 直接写入 2 分钟前的记录，确保 age > ttl
  store['tb_cache_seasons'] = { savedAt: Date.now() - 120 * 1000, data: [{ id: 's1' }] }
  const hit = cache.get(cache.KEYS.seasons, { ttl: 60 * 1000, maxAge: 24 * 60 * 60 * 1000 })
  assert.ok(hit)
  assert.equal(hit.fresh, false)
  // ttl 传 0 也必须生效，不能被 || 当成假值吞掉（maxAge 需大于 age，否则会被正确丢弃）
  const zero = cache.get(cache.KEYS.seasons, { ttl: 0, maxAge: 24 * 60 * 60 * 1000 })
  assert.ok(zero)
  assert.equal(zero.fresh, false)
})

test('cache: 超过 maxAge 后丢弃，避免展示太久远的数据', () => {
  const { cache } = freshEnv()
  cache.set(cache.KEYS.seasons, [{ id: 's1' }])
  assert.equal(cache.get(cache.KEYS.seasons, { maxAge: -1 }), null)
})

test('cache: 存储异常时不抛错', () => {
  const { cache } = freshEnv()
  global.wx.getStorageSync = () => {
    throw new Error('storage broken')
  }
  global.wx.setStorageSync = () => {
    throw new Error('storage full')
  }
  assert.equal(cache.get(cache.KEYS.seasons), null)
  assert.equal(cache.set(cache.KEYS.seasons, [1]), false)
})

test('cache: 脏数据（非对象）被忽略', () => {
  const { cache, store } = freshEnv()
  store['tb_cache_seasons'] = 'not-an-object'
  assert.equal(cache.get(cache.KEYS.seasons), null)
  store['tb_cache_seasons'] = { data: [1] } // 缺 savedAt
  assert.equal(cache.get(cache.KEYS.seasons), null)
})

// ---- 页面行为 ----
function loadPage(pagePath, deps) {
  let definition = null
  global.Page = (d) => {
    definition = d
  }
  for (const key of Object.keys(require.cache)) {
    if (key.includes('/utils/') || key.includes('/pages/')) delete require.cache[key]
  }
  require.cache[require.resolve('../utils/api')] = { exports: deps.api }
  require.cache[require.resolve('../utils/session')] = {
    exports: { getSession: () => null, roleLabel: () => '', isTenantAdmin: () => false }
  }
  require(pagePath)
  const page = Object.assign({}, definition)
  page.data = JSON.parse(JSON.stringify(definition.data))
  page.setData = function (patch) {
    Object.assign(this.data, patch)
  }
  return page
}

const SEASONS = '/Users/will/Projects/UP/Project/Thunder/Miniprogram/pages/seasons/seasons.js'
const MATCHES = '/Users/will/Projects/UP/Project/Thunder/Miniprogram/pages/matches/matches.js'

test('seasons: 无缓存时显示整屏加载，拿到数据后渲染', async () => {
  const { cache } = freshEnv()
  const page = loadPage(SEASONS, {
    api: { getSeasons: () => Promise.resolve({ data: [{ id: 's1', name: '2027开跳街舞' }] }) }
  })
  page.load()
  assert.equal(page.data.loading, true)
  await new Promise((r) => setTimeout(r, 0))
  assert.equal(page.data.loading, false)
  assert.equal(page.data.items.length, 1)
  assert.equal(page.data.items[0].name, '2027开跳街舞')
  // 已写入缓存
  assert.ok(cache.get(cache.KEYS.seasons))
})

test('seasons: 有新鲜缓存时立即渲染且不发请求', async () => {
  freshEnv()
  const cache = require('../utils/cache')
  cache.set(cache.KEYS.seasons, [{ id: 'cached', name: '缓存赛季' }])
  let called = 0
  const page = loadPage(SEASONS, {
    api: {
      getSeasons: () => {
        called++
        return Promise.resolve({ data: [] })
      }
    }
  })
  page.load()
  // 同步即可拿到内容，没有「正在加载」
  assert.equal(page.data.loading, false)
  assert.equal(page.data.items[0].name, '缓存赛季')
  assert.equal(called, 0)
})

test('seasons: 缓存过期时先渲染旧数据，再静默刷新', async () => {
  const { store } = freshEnv()
  // 直接写入一条 2 分钟前的缓存，使其超过 60 秒新鲜期
  store['tb_cache_seasons'] = {
    savedAt: Date.now() - 120 * 1000,
    data: [{ id: 'old', name: '旧赛季' }]
  }
  let called = 0
  const page = loadPage(SEASONS, {
    api: {
      getSeasons: () => {
        called++
        return Promise.resolve({ data: [{ id: 'new', name: '新赛季' }] })
      }
    }
  })
  page.load()
  // 同步阶段就渲染旧数据，没有整屏 loading
  assert.equal(page.data.loading, false)
  assert.equal(page.data.items[0].name, '旧赛季')
  await new Promise((r) => setTimeout(r, 0))
  // 后台刷新完成后替换为新数据
  assert.equal(called, 1)
  assert.equal(page.data.items[0].name, '新赛季')
})

test('seasons: 刷新失败但已有内容时保留列表，不显示报错页', async () => {
  freshEnv()
  const cache = require('../utils/cache')
  cache.set(cache.KEYS.seasons, [{ id: 'old', name: '旧赛季' }])
  const page = loadPage(SEASONS, {
    api: { getSeasons: () => Promise.reject({ message: 'network error' }) }
  })
  page.load(true) // 下拉刷新走网络
  await new Promise((r) => setTimeout(r, 0))
  // 下拉刷新不使用缓存，失败后应显示错误
  assert.ok(page.data.errorText)

  // 再模拟：已有内容时的失败
  page.data.items = [{ id: 'x', name: '已有内容' }]
  page.data.errorText = ''
  page.load(true)
  await new Promise((r) => setTimeout(r, 0))
  assert.equal(page.data.errorText, '')
  assert.equal(page.data.items.length, 1)
})

test('matches: 首页无搜索词时使用缓存', async () => {
  freshEnv()
  const cache = require('../utils/cache')
  cache.set(cache.KEYS.matches, {
    items: [{ id: 'm1', name: '缓存赛事' }],
    total: 1,
    lastPage: 1
  })
  let called = 0
  const page = loadPage(MATCHES, {
    api: {
      getMatches: () => {
        called++
        return Promise.resolve({ data: [], pagination: {} })
      }
    }
  })
  page.load(1)
  assert.equal(page.data.loading, false)
  assert.equal(page.data.items[0].name, '缓存赛事')
  assert.equal(called, 0)
})

test('matches: 有搜索词时绕过缓存', async () => {
  freshEnv()
  const cache = require('../utils/cache')
  cache.set(cache.KEYS.matches, { items: [{ id: 'm1', name: '缓存赛事' }], total: 1, lastPage: 1 })
  let receivedParams = null
  const page = loadPage(MATCHES, {
    api: {
      getMatches: (params) => {
        receivedParams = params
        return Promise.resolve({ data: [{ id: 'm2', name: '搜索结果' }], pagination: { total: 1, lastPage: 1 } })
      }
    }
  })
  page.data.keyword = '街舞'
  page.load(1)
  await new Promise((r) => setTimeout(r, 0))
  assert.equal(receivedParams.name, '街舞')
  assert.equal(page.data.items[0].name, '搜索结果')
})

test('matches: 翻页不使用缓存且追加列表', async () => {
  freshEnv()
  const page = loadPage(MATCHES, {
    api: {
      getMatches: () =>
        Promise.resolve({ data: [{ id: 'm2', name: '第二页' }], pagination: { total: 2, currentPage: 2, lastPage: 2 } })
    }
  })
  page.data.items = [{ id: 'm1', name: '第一页' }]
  page.data.page = 1
  page.data.lastPage = 2
  page.load(2)
  assert.equal(page.data.loadingMore, true)
  await new Promise((r) => setTimeout(r, 0))
  assert.equal(page.data.items.length, 2)
  assert.equal(page.data.items[1].name, '第二页')
})
