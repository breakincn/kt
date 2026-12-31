const api = require('../../utils/api')
const cache = require('../../utils/cache')
const format = require('../../utils/format')
const session = require('../../utils/session')

function normalizeSeason(season) {
  return {
    id: season.id,
    name: season.name || '未命名赛季',
    visual: season.visual || '',
    initial: format.firstChar(season.name),
    dateText: format.formatDate(season.createdAt)
  }
}

Page({
  data: {
    loading: true,
    loaded: false,
    errorText: '',
    items: [],
    roleLabel: '',
    isTenantAdmin: false
  },

  onLoad() {
    this.load()
  },

  onShow() {
    const s = session.getSession()
    this.setData({
      roleLabel: s ? session.roleLabel(s.role) : '',
      isTenantAdmin: !!s && session.isTenantAdmin(s.role)
    })
    if (!this.data.loaded && !this.data.loading) {
      this.load()
    }
  },

  onPullDownRefresh() {
    this.load(true)
  },

  // fromPull：下拉刷新，强制走网络；否则缓存够新就直接用，不再等网络
  load(fromPull) {
    const cached = fromPull ? null : cache.get(cache.KEYS.seasons)
    if (cached && Array.isArray(cached.data)) {
      // 有缓存：立即渲染，不再显示整屏「正在加载」
      this.setData({
        items: cached.data.map(normalizeSeason),
        loading: false,
        loaded: true,
        errorText: ''
      })
      // 缓存还在新鲜期内就不重复拉取
      if (cached.fresh) return
    } else {
      this.setData({ loading: true, errorText: '' })
    }

    api
      .getSeasons({ perPage: 50, currentPage: 1 })
      .then((res) => {
        const list = (res && res.data) || []
        cache.set(cache.KEYS.seasons, list)
        this.setData({
          items: list.map(normalizeSeason),
          loading: false,
          loaded: true
        })
      })
      .catch((err) => {
        // 已经有内容时静默失败，不把列表换成报错页
        if (this.data.items.length > 0) {
          this.setData({ loading: false })
          return
        }
        this.setData({
          loading: false,
          errorText: format.mapServerMessage(err.message)
        })
      })
      .then(() => {
        if (fromPull) wx.stopPullDownRefresh()
      })
  },

  onRetry() {
    this.load(true)
  },

  onTapSeason(event) {
    const id = event.currentTarget.dataset.id
    wx.navigateTo({ url: '/pages/season-detail/season-detail?id=' + id })
  },

  onGoLogin() {
    wx.navigateTo({ url: '/pages/login/login' })
  },

  onCreateSeason() {
    wx.navigateTo({ url: '/packages/admin/pages/season-create/season-create' })
  }
})
