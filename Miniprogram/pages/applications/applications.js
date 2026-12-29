const api = require('../../utils/api')
const format = require('../../utils/format')
const session = require('../../utils/session')

function normalizeApplication(app) {
  const event = (app.activity && app.activity.event) || {}
  const match = event.match || {}
  const meta = format.stateMeta(app.state)
  const metaParts = []
  if (event.type) metaParts.push(format.eventTypeLabel(event.type))
  if (event.style) metaParts.push(format.styleLabel(event.style))
  return {
    id: app.id,
    name: app.name || '',
    phone: app.phone || '',
    state: app.state || '',
    stateLabel: meta.label,
    stateCls: meta.cls,
    bibNo: app.bibNo || '',
    typeLabel: app.type === 'group' ? '团体' : '个人',
    eventName: event.name || '未知项目',
    eventMeta: metaParts.join(' · '),
    matchName: match.name || '',
    matchVisual: match.visual || '',
    initial: format.firstChar(event.name || app.name),
    createdText: format.formatDateTime(app.createdAt)
  }
}

Page({
  data: {
    loading: false,
    loaded: false,
    errorText: '',
    items: [],
    isLoggedIn: false,
    isPlayer: false,
    isStaff: false,
    roleLabel: ''
  },

  onShow() {
    const s = session.getSession()
    const loggedIn = !!s
    const isPlayer = loggedIn && session.isPlayer(s.role)
    const isStaff = loggedIn && session.isTenantAdmin(s.role)
    this.setData({
      isLoggedIn: loggedIn,
      isPlayer: isPlayer,
      isStaff: isStaff,
      roleLabel: loggedIn ? session.roleLabel(s.role) : ''
    })

    if (!isPlayer) {
      this.userId = ''
      this.setData({ items: [], loading: false, loaded: false, errorText: '' })
      return
    }

    const dirty = getApp().globalData.applicationsDirty
    if (this.userId !== s.userId || dirty || !this.data.loaded) {
      this.userId = s.userId
      this.load()
    }
  },

  onPullDownRefresh() {
    if (!this.data.isPlayer) {
      wx.stopPullDownRefresh()
      return
    }
    this.load(true)
  },

  load(fromPull) {
    this.setData({ loading: !fromPull, errorText: '' })
    api
      .getMyApplications()
      .then((res) => {
        const list = Array.isArray(res) ? res : (res && res.data) || []
        this.setData({
          items: list.map(normalizeApplication),
          loading: false,
          loaded: true
        })
        getApp().globalData.applicationsDirty = false
      })
      .catch((err) => {
        this.setData({
          loading: false,
          loaded: false,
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

  onGoLogin() {
    wx.navigateTo({ url: '/pages/login/login' })
  },

  onGoSeasons() {
    wx.switchTab({ url: '/pages/seasons/seasons' })
  },

  onGoCheckin() {
    wx.navigateTo({ url: '/pages/checkin/checkin' })
  },

  onTapApplication(event) {
    const index = Number(event.currentTarget.dataset.index)
    const item = this.data.items[index]
    if (!item) return
    getApp().globalData.currentApplication = item
    wx.navigateTo({ url: '/pages/application-detail/application-detail?id=' + item.id })
  }
})
