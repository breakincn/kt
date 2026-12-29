const api = require('../../../../utils/api')
const format = require('../../../../utils/format')
const ui = require('../../../../utils/ui')
const admin = require('../../common/admin')
const nav = require('../../common/nav')

function parseBibNoSpec(raw) {
  if (!raw) return null
  if (typeof raw === 'object') return raw
  try {
    return JSON.parse(raw)
  } catch (e) {
    return null
  }
}

function normalizeEvent(event, activityEventIds) {
  const bib = parseBibNoSpec(event.bibNoSpec)
  const status = event.status || 'new'
  return {
    id: event.id,
    name: event.name || '未命名项目',
    metaText: format.eventTypeLabel(event.type) + ' · ' + format.styleLabel(event.style),
    statusLabel: format.matchStatusLabel(status),
    statusCls: status === 'new' ? 'chip-info' : status === 'running' ? 'chip-ok' : 'chip-gray',
    bibText: bib ? '号码牌 ' + (bib.prefix || '') + bib.startNo + ' - ' + bib.endNo + (bib.suffix || '') : '',
    hasActivity: !!(activityEventIds && activityEventIds[event.id])
  }
}

Page({
  data: {
    loading: true,
    forbidden: false,
    errorText: '',
    matchId: '',
    matchLabel: '',
    matches: [],
    matchNames: [],
    matchPickerIndex: 0,
    events: [],
    showForm: false,
    saving: false,
    typeOptions: admin.EVENT_TYPE_OPTIONS,
    styleOptions: admin.STYLE_OPTIONS,
    typeIndex: 0,
    styleIndex: 0,
    form: { name: '', type: 'single', style: 'breaking', prefix: '', suffix: '', startNo: '1', endNo: '100' }
  },

  onLoad(options) {
    if (!nav.guardTenantAdmin(this)) return
    this.ready = false
    this.matchId = (options && options.matchId) || ''
    if (this.matchId) {
      this.loadMatches()
      this.loadEvents(this.matchId)
      return
    }
    this.loadMatches(true)
  },

  onShow() {
    if (this.ready && this.matchId) this.loadEvents(this.matchId)
  },

  onPullDownRefresh() {
    if (this.matchId) this.loadEvents(this.matchId, true)
    else wx.stopPullDownRefresh()
  },

  loadMatches(pickFirst) {
    api
      .getMatches({ perPage: 50, currentPage: 1 })
      .then((res) => {
        const list = (res && res.data) || []
        const names = list.map(function (match) {
          return match.name || '未命名赛事'
        })
        let index = 0
        if (this.matchId) {
          const found = list.findIndex(function (match) {
            return match.id === this.matchId
          }, this)
          if (found >= 0) index = found
        }
        this.setData({
          matches: list,
          matchNames: names,
          matchPickerIndex: index,
          matchLabel: names[index] || ''
        })
        if (pickFirst && list.length && !this.matchId) {
          this.matchId = list[0].id
          this.loadEvents(this.matchId)
        } else if (!list.length) {
          this.setData({ loading: false, errorText: '暂无可管理的赛事，请先创建赛事' })
        }
      })
      .catch((err) => {
        this.setData({ loading: false, errorText: format.mapServerMessage(err.message) })
      })
  },

  loadEvents(matchId, fromPull) {
    this.setData({ loading: true, errorText: '' })
    Promise.all([
      api.getEvents(matchId),
      api.getMatchActivities(matchId).catch(function () {
        return []
      })
    ])
      .then((results) => {
        const list = results[0] || []
        const activities = results[1] || []
        const activityEventIds = {}
        activities.forEach(function (activity) {
          const eventId = activity.eventId || (activity.event && activity.event.id)
          if (eventId) activityEventIds[eventId] = true
        })
        this.ready = true
        this.setData({
          loading: false,
          events: list.map(function (event) {
            return normalizeEvent(event, activityEventIds)
          })
        })
      })
      .catch((err) => {
        this.ready = true
        this.setData({ loading: false, errorText: format.mapServerMessage(err.message) })
      })
      .then(function () {
        if (fromPull) wx.stopPullDownRefresh()
      })
  },

  onRetry() {
    if (this.matchId) this.loadEvents(this.matchId)
    else this.loadMatches(true)
  },

  onMatchChange(event) {
    const index = Number(event.detail.value) || 0
    const match = this.data.matches[index]
    if (!match) return
    this.matchId = match.id
    this.setData({ matchPickerIndex: index, matchLabel: this.data.matchNames[index] || '', showForm: false })
    this.loadEvents(match.id)
  },

  onToggleForm() {
    this.setData({ showForm: !this.data.showForm })
  },

  onInput(event) {
    const field = event.currentTarget.dataset.field
    this.setData({ ['form.' + field]: event.detail.value })
  },

  onTypeChange(event) {
    const index = Number(event.detail.value) || 0
    this.setData({ typeIndex: index, 'form.type': this.data.typeOptions[index].value })
  },

  onStyleChange(event) {
    const index = Number(event.detail.value) || 0
    this.setData({ styleIndex: index, 'form.style': this.data.styleOptions[index].value })
  },

  async onSubmit() {
    if (this.data.saving || !this.matchId) return
    const error = admin.validateEventForm(this.data.form)
    if (error) {
      ui.toast(error)
      return
    }
    this.setData({ saving: true })
    try {
      await api.createEvent(this.matchId, admin.buildEventPayload(this.data.form))
      ui.toast('项目已创建', 'success')
      this.setData({
        showForm: false,
        form: { name: '', type: 'single', style: 'breaking', prefix: '', suffix: '', startNo: '1', endNo: '100' },
        typeIndex: 0,
        styleIndex: 0
      })
      this.loadEvents(this.matchId)
    } catch (err) {
      ui.showError(err)
    }
    this.setData({ saving: false })
  },

  onOpenPhase(event) {
    const id = event.currentTarget.dataset.id
    const name = event.currentTarget.dataset.name || ''
    wx.navigateTo({
      url:
        '/packages/admin/pages/phase-manage/phase-manage?eventId=' +
        encodeURIComponent(id) +
        '&eventName=' +
        encodeURIComponent(name) +
        (this.matchId ? '&matchId=' + encodeURIComponent(this.matchId) : '')
    })
  },

  onOpenActivity(event) {
    const id = event.currentTarget.dataset.id
    const name = event.currentTarget.dataset.name || ''
    wx.navigateTo({
      url:
        '/packages/admin/pages/activity-manage/activity-manage?eventId=' +
        encodeURIComponent(id) +
        '&eventName=' +
        encodeURIComponent(name) +
        (this.matchId ? '&matchId=' + encodeURIComponent(this.matchId) : '')
    })
  },

  onOpenSchedule() {
    wx.navigateTo({ url: '/packages/admin/pages/schedule-manage/schedule-manage?matchId=' + this.matchId })
  },

  onOpenOfficials() {
    wx.navigateTo({ url: '/packages/admin/pages/officials-manage/officials-manage?matchId=' + this.matchId })
  }
})
