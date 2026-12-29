const judgeApi = require('../../../../utils/judge-api')
const api = require('../../../../utils/api')
const session = require('../../../../utils/session')
const ui = require('../../../../utils/ui')
const util = require('../../common/util')

Page({
  data: {
    loading: true,
    refreshing: false,
    errorText: '',
    roleLabel: '',
    allItems: [],
    visibleItems: [],
    matches: [],
    selectedMatchId: '',
    rankingMatchId: '',
    pendingCount: 0,
    lockedCount: 0
  },

  onLoad() {
    const s = session.getSession()
    if (!s) {
      wx.reLaunch({ url: '/pages/login/login' })
      return
    }
    if (session.isJudge(s.role)) {
      wx.redirectTo({ url: '/packages/judge/pages/workbench/workbench' })
      return
    }
    if (!session.isReviewer(s.role)) {
      ui.toast('当前账号不是裁判长或主评审')
      setTimeout(function () {
        wx.switchTab({ url: '/pages/me/me' })
      }, 500)
      return
    }
    this.setData({ roleLabel: session.roleLabel(s.role) })
  },

  onShow() {
    if (!session.isReviewer((session.getSession() || {}).role)) return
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
      const raw = await judgeApi.getReviewQueue()
      this.decorate(Array.isArray(raw) ? raw : [])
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
    const matchMap = {}
    const items = raw.map(function (item) {
      const snapshot = item.snapshot || {}
      if (item.matchId) {
        matchMap[item.matchId] = {
          matchId: item.matchId,
          matchName: item.matchName || item.matchId
        }
      }
      const breakers = snapshot.breakers || []
      const names = breakers.map(function (b) {
        return b.name
      })
      const blockers = item.blockers || []
      const resultStatus = item.resultStatus
      let stateLabel = '待确认'
      let stateClass = 'j-chip-green'
      if (resultStatus === 'locked') {
        stateLabel = '已锁定'
        stateClass = 'j-chip-green'
      } else if (resultStatus === 'confirmed') {
        stateLabel = '已确认'
        stateClass = 'j-chip-blue'
      } else if (blockers.length) {
        stateLabel = '待处理 ' + blockers.length
        stateClass = 'j-chip-yellow'
      }
      if (!item.canReview) {
        stateLabel = '本人已评分'
        stateClass = 'j-chip'
      }
      return {
        publicationId: item.publicationId,
        matchId: item.matchId || '',
        matchName: item.matchName || '',
        title: (snapshot.eventName || '赛事项目') + ' · ' + (snapshot.phaseName || '阶段'),
        battleLabel: '第 ' + (Number(snapshot.battleIndex) + 1) + ' 场 · ' + util.modeLabel(item.mode),
        participantsText: names.join('  /  '),
        progress: item.progress || { total: 0, submitted: 0, absent: 0 },
        blockerText: blockers
          .slice(0, 2)
          .map(function (b) {
            return b.message
          })
          .join('；'),
        extraBlockerCount: Math.max(0, blockers.length - 2),
        stateLabel: stateLabel,
        stateClass: stateClass,
        canReview: !!item.canReview,
        resultStatus: resultStatus || ''
      }
    })
    const matches = Object.keys(matchMap).map(function (key) {
      return matchMap[key]
    })
    let selected = this.data.selectedMatchId
    if (selected && !matchMap[selected]) selected = ''
    this.setData({
      allItems: items,
      matches: matches,
      selectedMatchId: selected
    })
    this.applyFilter()
  },

  applyFilter() {
    const selected = this.data.selectedMatchId
    const all = this.data.allItems
    const visible = selected
      ? all.filter(function (item) {
          return item.matchId === selected
        })
      : all
    const pendingCount = visible.filter(function (item) {
      return item.canReview && item.resultStatus !== 'locked' && item.resultStatus !== 'confirmed'
    }).length
    const lockedCount = visible.filter(function (item) {
      return item.resultStatus === 'locked'
    }).length
    const rankingMatchId = selected || (this.data.matches.length === 1 ? this.data.matches[0].matchId : '')
    this.setData({
      visibleItems: visible,
      pendingCount: pendingCount,
      lockedCount: lockedCount,
      rankingMatchId: rankingMatchId
    })
  },

  onSelectMatch(event) {
    const matchId = event.currentTarget.dataset.id || ''
    this.setData({ selectedMatchId: matchId })
    this.applyFilter()
  },

  onPullDown() {
    this.setData({ refreshing: true })
    this.load(true)
  },

  onRetry() {
    this.load(false)
  },

  onOpenDetail(event) {
    const publicationId = event.currentTarget.dataset.id
    wx.navigateTo({
      url: '/packages/judge/pages/review-detail/review-detail?publicationId=' + encodeURIComponent(publicationId)
    })
  },

  onOpenRanking() {
    if (!this.data.rankingMatchId) {
      ui.toast('请先选择一场赛事查看排名')
      return
    }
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
      // ignore
    }
    session.clearSession()
    wx.reLaunch({ url: '/pages/login/login' })
  }
})
