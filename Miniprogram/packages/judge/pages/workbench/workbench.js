const judgeApi = require('../../../../utils/judge-api')
const api = require('../../../../utils/api')
const session = require('../../../../utils/session')
const ui = require('../../../../utils/ui')
const util = require('../../common/util')

const STATE_CLASS = {
  pending: 'j-chip-yellow',
  returned: 'j-chip-yellow',
  submitted: 'j-chip-blue',
  confirmed: 'j-chip-blue',
  locked: 'j-chip-green',
  absent: 'j-chip-red'
}

Page({
  data: {
    loading: true,
    refreshing: false,
    errorText: '',
    roleLabel: '',
    items: [],
    visibleItems: [],
    filters: [],
    filter: 'pending',
    rankingMatchId: ''
  },

  onLoad() {
    const s = session.getSession()
    if (!s) {
      wx.reLaunch({ url: '/pages/login/login' })
      return
    }
    if (session.isReviewer(s.role)) {
      wx.redirectTo({ url: '/packages/judge/pages/review/review' })
      return
    }
    if (!session.isJudge(s.role)) {
      ui.toast('当前账号不是裁判身份')
      setTimeout(function () {
        wx.switchTab({ url: '/pages/me/me' })
      }, 500)
      return
    }
    this.setData({ roleLabel: session.roleLabel(s.role) })
  },

  onShow() {
    if (!session.isJudge((session.getSession() || {}).role)) return
    this.startPolling()
    this.load(false)
  },

  onHide() {
    this.stopPolling()
  },

  onUnload() {
    this.stopPolling()
  },

  startPolling() {
    this.stopPolling()
    this.timer = setInterval(() => {
      this.load(true)
    }, 8000)
  },

  stopPolling() {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
  },

  async load(silent) {
    if (this.loadingRequest) return
    this.loadingRequest = true
    if (!silent) this.setData({ loading: true, errorText: '' })
    try {
      const list = await judgeApi.getMyTasks()
      const raw = Array.isArray(list) ? list : []
      this.tasksRaw = raw
      this.decorate(raw)
      if (this.data.errorText) this.setData({ errorText: '' })
    } catch (err) {
      if (!silent) this.setData({ errorText: util.errorText(err) })
      if (err && err.needLogin) util.showError(err)
    } finally {
      this.loadingRequest = false
      this.setData({ loading: false, refreshing: false })
    }
  },

  decorate(raw) {
    const matchIds = []
    const items = raw.map(function (item) {
      const snapshot = item.snapshot || {}
      const breakers = snapshot.breakers || []
      const names = breakers.map(function (b) {
        if (snapshot.battleType === 'versus') return util.sideLabel(b.side) + ' ' + b.name
        return b.name
      })
      const state = item.state || 'pending'
      if (snapshot.matchId && matchIds.indexOf(snapshot.matchId) < 0) matchIds.push(snapshot.matchId)
      return {
        taskId: item.taskId,
        state: state,
        stateLabel: util.taskStateLabel(state),
        stateClass: STATE_CLASS[state] || 'j-chip',
        drift: !!item.drift,
        canScore: !!item.canScore,
        returnReason: item.returnReason || '',
        title: (snapshot.eventName || '赛事项目') + ' · ' + (snapshot.phaseName || '阶段'),
        battleLabel: '第 ' + (Number(snapshot.battleIndex) + 1) + ' 场 · ' + util.modeLabel(item.rule && item.rule.mode),
        participantsText: names.join('  /  '),
        roundLabel: '计分轮 ' + ((snapshot.roundIndex || 0) + 1),
        ruleText: util.ruleSummary(item.rule),
        progress: item.progress || { total: 0, submitted: 0, absent: 0 },
        progressPct: item.progress && item.progress.total ? Math.round((item.progress.submitted / item.progress.total) * 100) : 0,
        updatedText: util.formatDateTime(item.updatedAt),
        matchId: snapshot.matchId || ''
      }
    })
    if (this.data.filter === 'done' && items.some((i) => i.state === 'absent')) {
      // keep filter
    }
    this.decorateItems = items
    this.setData({ rankingMatchId: matchIds.length === 1 ? matchIds[0] : '' })
    this.applyFilter(items)
  },

  applyFilter(items) {
    const all = items || this.decorateItems || []
    const filter = this.data.filter
    const isPending = function (item) {
      return item.state === 'pending' || item.state === 'returned'
    }
    const isSubmitted = function (item) {
      return item.state === 'submitted' || item.state === 'confirmed'
    }
    const isDone = function (item) {
      return item.state === 'locked' || item.state === 'absent'
    }
    const counts = {
      pending: all.filter(isPending).length,
      submitted: all.filter(isSubmitted).length,
      done: all.filter(isDone).length,
      all: all.length
    }
    const visible =
      filter === 'pending'
        ? all.filter(isPending)
        : filter === 'submitted'
          ? all.filter(isSubmitted)
          : filter === 'done'
            ? all.filter(isDone)
            : all
    const filters = [
      { key: 'pending', label: '待评分', count: counts.pending },
      { key: 'submitted', label: '已提交', count: counts.submitted },
      { key: 'done', label: '已结束', count: counts.done },
      { key: 'all', label: '全部', count: counts.all }
    ]
    this.setData({ items: all, visibleItems: visible, filters: filters })
  },

  onFilter(event) {
    const key = event.currentTarget.dataset.key
    if (!key || key === this.data.filter) return
    this.setData({ filter: key })
    this.applyFilter()
  },

  onPullDown() {
    this.setData({ refreshing: true })
    this.load(true)
  },

  onRetry() {
    this.load(false)
  },

  onOpenTask(event) {
    const index = Number(event.currentTarget.dataset.index)
    const item = this.data.visibleItems[index]
    if (!item) return
    const page = item.canScore ? 'score' : 'task'
    wx.navigateTo({
      url: '/packages/judge/pages/' + page + '/' + page + '?taskId=' + encodeURIComponent(item.taskId)
    })
  },

  onOpenRanking() {
    if (!this.data.rankingMatchId) return
    wx.navigateTo({
      url: '/packages/judge/pages/ranking/ranking?matchId=' + encodeURIComponent(this.data.rankingMatchId)
    })
  },

  async onLogout() {
    const ok = await ui.confirm('确定退出当前工作人员账号吗？', '退出登录')
    if (!ok) return
    this.stopPolling()
    try {
      await api.signOut()
    } catch (e) {
      // 失效令牌忽略
    }
    session.clearSession()
    wx.reLaunch({ url: '/pages/login/login' })
  }
})
