const api = require('../../utils/api')
const format = require('../../utils/format')
const session = require('../../utils/session')

function parseRichText(raw) {
  if (!raw) return ''
  const text = String(raw).trim()
  if (!text) return ''
  try {
    const parsed = JSON.parse(text)
    if (Array.isArray(parsed)) {
      return parsed
        .map(function (node) {
          if (typeof node === 'string') return node
          if (node && typeof node === 'object') return node.content || node.text || ''
          return ''
        })
        .filter(Boolean)
        .join('\n')
    }
    if (parsed && typeof parsed === 'object') return String(parsed.content || parsed.text || '')
  } catch (e) {
    // plain text
  }
  return text
}

function buildFieldLabels(fields, dict) {
  return (fields || [])
    .map(function (key) {
      return dict[key] || key
    })
    .join('、')
}

Page({
  data: {
    loading: true,
    errorText: '',
    activityId: '',
    eventName: '',
    metaText: '',
    regTimeText: '',
    checkInTimeText: '',
    feeText: '',
    quotaText: '',
    status: null,
    requirementLines: [],
    inputLabels: '',
    uploadLabels: '',
    remarkText: '',
    eventType: '',
    ctaText: '',
    ctaEnabled: false,
    ctaAction: 'none',
    tipText: ''
  },

  onLoad(options) {
    this.activityId = options.activityId || ''
    this.setData({ activityId: this.activityId })
    this.load()
  },

  onShow() {
    // 账号状态可能在登录页发生变化，重新计算一次按钮
    if (!this.data.loading && !this.data.errorText) {
      this.applyAction(this.data.status)
    }
  },

  onPullDownRefresh() {
    this.load(true)
  },

  load(fromPull) {
    if (!this.activityId) {
      this.setData({ loading: false, errorText: '缺少活动 ID' })
      return
    }
    this.setData({ loading: true, errorText: '' })
    api
      .getActivity(this.activityId)
      .then((activity) => {
        const eventId = activity.eventId || ''
        if (!eventId) return { activity: activity, event: {} }
        return api
          .getEvent(eventId)
          .catch(function () {
            return {}
          })
          .then(function (event) {
            return { activity: activity, event: event || {} }
          })
      })
      .then((bundle) => {
        const activity = bundle.activity || {}
        const event = bundle.event || {}
        const status = format.registrationStatus(activity.registrationDateSpan)
        const metaParts = []
        if (event.type) metaParts.push(format.eventTypeLabel(event.type))
        if (event.style) metaParts.push(format.styleLabel(event.style))
        this.setData({
          loading: false,
          eventName: event.name || '未命名项目',
          eventType: event.type || '',
          metaText: metaParts.join(' · '),
          regTimeText: format.formatSpan(activity.registrationDateSpan),
          checkInTimeText: format.formatSpan(activity.checkInDateSpan),
          feeText: format.paymentText(activity.payment),
          quotaText: activity.maxNumOfApps ? '限报 ' + activity.maxNumOfApps + ' 人/队' : '',
          status: status,
          requirementLines: format.requirementTexts(activity.requirement, event.type),
          inputLabels: buildFieldLabels(activity.inputFields, format.INPUT_FIELD_LABELS),
          uploadLabels: buildFieldLabels(activity.uploadFields, format.UPLOAD_FIELD_LABELS),
          remarkText: parseRichText(activity.remark)
        })
        this.applyAction(status)
      })
      .catch((err) => {
        this.setData({ loading: false, errorText: format.mapServerMessage(err.message) })
      })
      .then(() => {
        if (fromPull) wx.stopPullDownRefresh()
      })
  },

  applyAction(status) {
    const s = session.getSession()
    const current = status || this.data.status || { open: false, key: 'closed' }
    if (!current.open) {
      this.setData({
        ctaText: current.key === 'notStart' ? '报名尚未开始' : '报名已截止',
        ctaEnabled: false,
        ctaAction: 'none',
        tipText: ''
      })
      return
    }
    if (!s) {
      this.setData({
        ctaText: '登录后报名',
        ctaEnabled: true,
        ctaAction: 'login',
        tipText: '报名需要选手账号，支持微信一键登录 / 注册 / 账号密码登录。'
      })
      return
    }
    if (s.role !== 'player') {
      this.setData({
        ctaText: '仅选手账号可提交报名',
        ctaEnabled: false,
        ctaAction: 'none',
        tipText: '当前为 ' + session.roleLabel(s.role) + ' 账号，可进入报名审核 / 检录工作台处理报名与检录。'
      })
      return
    }
    this.setData({
      ctaText: '立即报名',
      ctaEnabled: true,
      ctaAction: 'register',
      tipText: ''
    })
  },

  onRetry() {
    this.load()
  },

  onCtaTap() {
    const action = this.data.ctaAction
    if (action === 'login') {
      wx.navigateTo({ url: '/pages/login/login' })
    } else if (action === 'register') {
      wx.navigateTo({ url: '/pages/registration/registration?activityId=' + this.activityId })
    }
  },

  onOpenCheckin() {
    if (!session.isLoggedIn()) {
      wx.navigateTo({ url: '/pages/login/login' })
      return
    }
    wx.navigateTo({ url: '/pages/checkin/checkin' })
  }
})
