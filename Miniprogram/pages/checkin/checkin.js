const api = require('../../utils/api')
const format = require('../../utils/format')
const session = require('../../utils/session')
const ui = require('../../utils/ui')

const TABS = [
  { key: 'pending', label: '待审核' },
  { key: 'noShow', label: '待检录' },
  { key: 'checkedIn', label: '已检录' },
  { key: 'all', label: '全部' }
]

function normalizeApplication(app) {
  const profile = Array.isArray(app.profile) && app.profile.length ? app.profile[0] : {}
  const meta = format.stateMeta(app.state)
  return {
    id: app.id,
    state: app.state || '',
    stateLabel: meta.label,
    stateCls: meta.cls,
    name: app.name || profile.name || '',
    phone: app.phone || profile.phone || '',
    bibNo: app.bibNo || '',
    typeLabel: app.type === 'group' ? '团体' : '个人',
    idCard: profile.idCard || '',
    emergency: profile.emergency || '',
    clubName: (profile.athlete && profile.athlete.clubName) || '',
    createdText: format.formatDateTime(app.createdAt),
    canApprove: app.state === 'pending',
    canCheckIn: app.state === 'noShow'
  }
}

Page({
  data: {
    loading: true,
    errorText: '',
    forbidden: false,
    matchId: '',
    matches: [],
    matchNames: [],
    matchPickerIndex: 0,
    matchLabel: '',
    activities: [],
    activityNames: [],
    activityPickerIndex: 0,
    activityLabel: '',
    activityId: '',
    tab: 'pending',
    tabs: [],
    allApps: [],
    filtered: [],
    actingId: ''
  },

  onLoad(options) {
    this.matchId = options.matchId || ''
    this.setData({ matchId: this.matchId })
    const s = session.getSession()
    if (!s) {
      wx.redirectTo({ url: '/pages/login/login' })
      return
    }
    if (!session.isTenantAdmin(s.role)) {
      this.setData({
        loading: false,
        forbidden: true,
        errorText:
          '检录工作台仅支持租户管理员账号（当前角色：' + session.roleLabel(s.role) + '）。选手账号请在「报名」中查看自己的报名与检录状态。'
      })
      return
    }
    if (this.matchId) {
      this.loadActivities(this.matchId)
    } else {
      this.loadMatches()
    }
  },

  loadMatches() {
    this.setData({ loading: true, errorText: '' })
    api
      .getMatches({ perPage: 30, currentPage: 1 })
      .then((res) => {
        const list = (res && res.data) || []
        if (!list.length) {
          this.setData({ loading: false, errorText: '暂无可管理的赛事' })
          return
        }
        const names = list.map(function (m) {
          return m.name || '未命名赛事'
        })
        this.setData({
          matches: list,
          matchNames: names,
          matchPickerIndex: 0,
          matchLabel: names[0]
        })
        this.loadActivities(list[0].id)
      })
      .catch((err) => {
        this.setData({ loading: false, errorText: format.mapServerMessage(err.message) })
      })
  },

  loadActivities(matchId) {
    this.setData({ loading: true, errorText: '' })
    api
      .getMatchActivities(matchId)
      .then((list) => {
        const activities = (list || []).map(function (a) {
          return {
            id: a.id,
            name: (a.event && a.event.name) || '未命名项目'
          }
        })
        if (!activities.length) {
          this.setData({
            loading: false,
            activities: [],
            activityNames: [],
            activityLabel: '',
            activityId: '',
            allApps: [],
            filtered: [],
            tabs: [],
            errorText: '该赛事暂无可管理的报名活动'
          })
          return
        }
        const names = activities.map(function (a) {
          return a.name
        })
        this.setData({
          activities: activities,
          activityNames: names,
          activityPickerIndex: 0,
          activityLabel: names[0]
        })
        this.loadApplications(activities[0].id)
      })
      .catch((err) => {
        this.setData({ loading: false, errorText: format.mapServerMessage(err.message) })
      })
  },

  loadApplications(activityId) {
    if (!activityId) return
    this.setData({ loading: true, errorText: '', activityId: activityId })
    api
      .getActivityApplications(activityId)
      .then((res) => {
        const list = Array.isArray(res) ? res : (res && res.data) || []
        this.setData({
          allApps: list.map(normalizeApplication),
          loading: false
        })
        this.applyTab(this.data.tab)
      })
      .catch((err) => {
        this.setData({ loading: false, errorText: format.mapServerMessage(err.message) })
      })
  },

  applyTab(tab) {
    const all = this.data.allApps || []
    const counts = { pending: 0, noShow: 0, checkedIn: 0, all: all.length }
    all.forEach(function (app) {
      if (counts[app.state] !== undefined) counts[app.state] = counts[app.state] + 1
    })
    const tabs = TABS.map(function (t) {
      return {
        key: t.key,
        label: t.label,
        count: counts[t.key] || 0,
        active: t.key === tab
      }
    })
    const filtered =
      tab === 'all'
        ? all
        : all.filter(function (app) {
            return app.state === tab
          })
    this.setData({ tab: tab, tabs: tabs, filtered: filtered })
  },

  onMatchChange(event) {
    const index = Number(event.detail.value) || 0
    const match = this.data.matches[index]
    if (!match) return
    this.setData({ matchPickerIndex: index, matchLabel: this.data.matchNames[index] || '' })
    this.loadActivities(match.id)
  },

  onActivityChange(event) {
    const index = Number(event.detail.value) || 0
    const activity = this.data.activities[index]
    if (!activity) return
    this.setData({ activityPickerIndex: index, activityLabel: this.data.activityNames[index] || '' })
    this.loadApplications(activity.id)
  },

  onTabTap(event) {
    const tab = event.currentTarget.dataset.tab
    if (!tab || tab === this.data.tab) return
    this.applyTab(tab)
  },

  onRefresh() {
    this.loadApplications(this.data.activityId)
  },

  onRetry() {
    if (this.data.activityId) {
      this.loadApplications(this.data.activityId)
    } else if (this.matchId) {
      this.loadActivities(this.matchId)
    } else {
      this.loadMatches()
    }
  },

  runAction(id, task, successText) {
    if (this.data.actingId) return
    this.setData({ actingId: id })
    task()
      .then(() => {
        ui.toast(successText, 'success')
        this.loadApplications(this.data.activityId)
      })
      .catch((err) => {
        ui.showError(err)
      })
      .then(() => {
        this.setData({ actingId: '' })
      })
  },

  onApprove(event) {
    const id = event.currentTarget.dataset.id
    ui.confirm('通过该报名申请？通过后会生成参赛号码，需要检录的活动将进入「待检录」。', '审核通过').then((ok) => {
      if (!ok) return
      this.runAction(
        id,
        function () {
          return api.approveApplication(id)
        },
        '已通过审核'
      )
    })
  },

  onReject(event) {
    const id = event.currentTarget.dataset.id
    ui.confirm('驳回该报名申请？驳回后选手可在报名开放期内修改并重新提交。', '驳回报名').then((ok) => {
      if (!ok) return
      this.runAction(
        id,
        function () {
          return api.rejectApplication(id)
        },
        '已驳回'
      )
    })
  },

  onCheckIn(event) {
    const id = event.currentTarget.dataset.id
    ui.confirm('确认为该选手完成现场检录？', '现场检录').then((ok) => {
      if (!ok) return
      this.runAction(
        id,
        function () {
          return api.checkInApplication(id)
        },
        '检录成功'
      )
    })
  }
})
