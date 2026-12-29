const api = require('../../utils/api')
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

  load(fromPull) {
    this.setData({ loading: true, errorText: '' })
    api
      .getSeasons({ perPage: 50, currentPage: 1 })
      .then((res) => {
        const list = (res && res.data) || []
        this.setData({
          items: list.map(normalizeSeason),
          loading: false,
          loaded: true
        })
      })
      .catch((err) => {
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
    this.load()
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
