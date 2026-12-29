const api = require('../../utils/api')
const format = require('../../utils/format')
const session = require('../../utils/session')

const STATE_TIPS = {
  pending: '报名资料已提交，请等待主办方审核。审核通过后会生成参赛号码。',
  approved: '报名已通过审核，请按赛事时间与地点到场参赛。',
  rejected: '很遗憾，本次报名未通过审核。如报名仍在开放期，可重新提交报名。',
  noShow: '报名已通过，目前等待现场检录。请在检录时间内到达现场完成检录。',
  checkedIn: '已完成现场检录，预祝比赛顺利！'
}

function normalizeApplication(app) {
  const event = (app.activity && app.activity.event) || {}
  const match = event.match || {}
  const meta = format.stateMeta(app.state)
  const metaParts = []
  if (event.type) metaParts.push(format.eventTypeLabel(event.type))
  if (event.style) metaParts.push(format.styleLabel(event.style))
  return {
    id: app.id,
    state: app.state || '',
    stateLabel: meta.label,
    stateCls: meta.cls,
    name: app.name || '',
    phone: app.phone || '',
    bibNo: app.bibNo || '',
    typeLabel: app.type === 'group' ? '团体' : '个人',
    eventName: event.name || '未知项目',
    eventMeta: metaParts.join(' · '),
    matchName: match.name || '',
    createdText: format.formatDateTime(app.createdAt),
    updatedText: format.formatDateTime(app.updatedAt)
  }
}

Page({
  data: {
    loading: false,
    errorText: '',
    item: null,
    tipText: ''
  },

  onLoad(options) {
    this.applicationId = options.id || ''
    const cached = getApp().globalData.currentApplication
    if (cached && cached.id === this.applicationId) {
      this.applyItem(cached)
    }
    this.refreshFromServer()
  },

  applyItem(item) {
    this.setData({
      item: item,
      tipText: STATE_TIPS[item.state] || '报名状态以主办方通知为准。'
    })
  },

  refreshFromServer() {
    const s = session.getSession()
    if (!this.applicationId) {
      if (!this.data.item) this.setData({ errorText: '缺少报名记录' })
      return
    }
    if (!s || !session.isPlayer(s.role)) {
      if (!this.data.item) this.setData({ errorText: '无法读取该报名记录，请返回列表查看' })
      return
    }
    this.setData({ loading: !this.data.item, errorText: '' })
    api
      .getMyApplications()
      .then((res) => {
        const list = Array.isArray(res) ? res : (res && res.data) || []
        const matched = list.filter((app) => app.id === this.applicationId)[0]
        if (matched) {
          const normalized = normalizeApplication(matched)
          getApp().globalData.currentApplication = normalized
          this.applyItem(normalized)
        } else if (!this.data.item) {
          this.setData({ errorText: '未找到该报名记录' })
        }
        this.setData({ loading: false })
      })
      .catch((err) => {
        this.setData({ loading: false })
        if (!this.data.item) {
          this.setData({ errorText: format.mapServerMessage(err.message) })
        }
      })
  },

  onBackToList() {
    wx.switchTab({ url: '/pages/applications/applications' })
  }
})
