const api = require('../../utils/api')
const format = require('../../utils/format')
const hero = require('../../utils/hero')
const session = require('../../utils/session')

function parseIntro(raw) {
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

function pickEvent(activity, eventMap) {
  if (activity.event && activity.event.id) return activity.event
  return eventMap[activity.eventId] || {}
}

function normalizeActivity(activity, eventMap) {
  const event = pickEvent(activity, eventMap)
  const status = format.registrationStatus(activity.registrationDateSpan)
  return {
    activityId: activity.id,
    eventId: activity.eventId || event.id || '',
    eventName: event.name || '未命名项目',
    initial: format.firstChar(event.name),
    metaText: format.eventTypeLabel(event.type) + ' · ' + format.styleLabel(event.style),
    regTimeText: format.formatSpan(activity.registrationDateSpan),
    statusLabel: status.label,
    statusCls: status.cls,
    open: status.open,
    feeText: format.paymentText(activity.payment)
  }
}

Page({
  data: {
    loading: true,
    errorText: '',
    match: null,
    introText: '',
    activities: [],
    isStaff: false,
    // 横幅高度按图片原始比例自适应，初始用下限避免图片未加载时塌陷
    heroHeight: hero.HERO_MIN_HEIGHT_RPX,
    heroBroken: false
  },

  onLoad(options) {
    this.matchId = options.id || ''
    const s = session.getSession()
    this.setData({ isStaff: !!s && session.isTenantAdmin(s.role) })
    this.load()
  },

  onHeroLoad(event) {
    const height = hero.heroHeightFromLoadEvent(event)
    if (height !== null && height !== this.data.heroHeight) {
      this.setData({ heroHeight: height })
    }
  },

  onHeroError() {
    // 图片加载失败时退回文字占位，不留一块空白
    this.setData({ heroBroken: true })
  },

  onShow() {
    const s = session.getSession()
    this.setData({ isStaff: !!s && session.isTenantAdmin(s.role) })
  },

  onPullDownRefresh() {
    this.load(true)
  },

  load(fromPull) {
    if (!this.matchId) {
      this.setData({ loading: false, errorText: '缺少赛事 ID' })
      return
    }
    this.setData({ loading: true, errorText: '' })
    Promise.all([
      api.getMatch(this.matchId),
      api.getMatchIntroduction(this.matchId).catch(function () {
        return null
      }),
      api.getEvents(this.matchId).catch(function () {
        return []
      }),
      api.getMatchActivities(this.matchId).catch(function () {
        return []
      })
    ])
      .then((results) => {
        const match = results[0] || {}
        const intro = results[1] || {}
        const events = results[2] || []
        const activities = results[3] || []
        const eventMap = {}
        events.forEach(function (ev) {
          if (ev && ev.id) eventMap[ev.id] = ev
        })
        const location = match.location || {}
        this.setData({
          loading: false,
          heroBroken: false,
          match: {
            id: match.id,
            name: match.name || '未命名赛事',
            visual: match.visual || '',
            initial: format.firstChar(match.name),
            dateText: format.formatDateRange(match.competitionStartFrom, match.competitionEndAt),
            address: location.address || '',
            seasonName: (match.season && match.season.name) || '',
            statusLabel: format.matchStatusLabel(match.status)
          },
          introText: parseIntro(intro.content),
          activities: activities.map(function (activity) {
            return normalizeActivity(activity, eventMap)
          })
        })
      })
      .catch((err) => {
        this.setData({ loading: false, errorText: format.mapServerMessage(err.message) })
      })
      .then(() => {
        if (fromPull) wx.stopPullDownRefresh()
      })
  },

  onRetry() {
    this.load()
  },

  onTapActivity(event) {
    wx.navigateTo({ url: '/pages/activity-detail/activity-detail?activityId=' + event.currentTarget.dataset.id })
  },

  onOpenCheckin() {
    wx.navigateTo({ url: '/pages/checkin/checkin?matchId=' + this.matchId })
  },

  onOpenPublish() {
    wx.navigateTo({ url: '/packages/judge/pages/admin-publish/admin-publish?matchId=' + this.matchId })
  },

  onOpenEvents() {
    wx.navigateTo({ url: '/packages/admin/pages/event-manage/event-manage?matchId=' + this.matchId })
  },

  onOpenPhases() {
    wx.navigateTo({ url: '/packages/admin/pages/phase-manage/phase-manage?matchId=' + this.matchId })
  },

  onOpenSchedule() {
    wx.navigateTo({ url: '/packages/admin/pages/schedule-manage/schedule-manage?matchId=' + this.matchId })
  },

  onOpenOfficials() {
    wx.navigateTo({ url: '/packages/admin/pages/officials-manage/officials-manage?matchId=' + this.matchId })
  }
})
