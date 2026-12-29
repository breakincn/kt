const judgeApi = require('../../../../utils/judge-api')
const session = require('../../../../utils/session')
const util = require('../../common/util')

Page({
  data: {
    loading: true,
    errorText: '',
    taskId: '',
    detail: null,
    stateLabel: '',
    stateClass: '',
    participants: [],
    summaryRows: [],
    ruleText: '',
    modeLabel: '',
    canScore: false
  },

  onLoad(options) {
    this.taskId = (options && options.taskId) || ''
    const s = session.getSession()
    if (!s || !session.isJudge(s.role)) {
      wx.reLaunch({ url: '/pages/login/login' })
      return
    }
    if (!this.taskId) {
      this.setData({ loading: false, errorText: '缺少任务 ID' })
      return
    }
    this.setData({ taskId: this.taskId })
  },

  onShow() {
    if (this.taskId) this.load()
  },

  async load() {
    this.setData({ loading: true, errorText: '' })
    try {
      const detail = await judgeApi.getTask(this.taskId)
      const snapshot = detail.publication.snapshot || {}
      const names = {}
      const participants = (snapshot.breakers || []).map(function (b) {
        names[b.breakerId] = b.name
        return {
          breakerId: b.breakerId,
          name: b.name,
          bibNo: b.bibNo,
          side: util.sideLabel(b.side),
          sideClass: b.side === 'red' ? 'side-red' : b.side === 'blue' ? 'side-blue' : 'side-solo'
        }
      })
      const rule = detail.publication.rule || {}
      const digits = Number.isInteger(rule.decimals) ? rule.decimals : 2
      const card = detail.latestCard
      const computed = (card && card.computed) || null
      const summaryRows = []
      if (computed) {
        if (computed.mode === 'audition') {
          ;(computed.rows || []).forEach(function (row) {
            summaryRows.push({ label: names[row.breakerId] || row.breakerId, value: Number(row.score).toFixed(digits) + ' 分' })
          })
        } else if (computed.mode === 'versus') {
          summaryRows.push({ label: '红方 ' + (names[computed.redBreakerId] || ''), value: Number(computed.redScore).toFixed(digits) })
          summaryRows.push({ label: '蓝方 ' + (names[computed.blueBreakerId] || ''), value: Number(computed.blueScore).toFixed(digits) })
          summaryRows.push({
            label: '净胜',
            value: (computed.margin > 0 ? '+' : '') + Number(computed.margin).toFixed(digits) + '（' + (computed.outcome === 'tie' ? '平' : computed.outcome === 'red' ? '红方' : '蓝方') + '）'
          })
        } else if (computed.mode === 'vote') {
          summaryRows.push({ label: '投票', value: names[computed.breakerId] || computed.breakerId })
        }
      }
      const state = detail.task.state
      const classMap = {
        pending: 'j-chip-yellow',
        returned: 'j-chip-yellow',
        submitted: 'j-chip-blue',
        confirmed: 'j-chip-blue',
        locked: 'j-chip-green',
        absent: 'j-chip-red'
      }
      this.setData({
        loading: false,
        detail: detail,
        stateLabel: util.taskStateLabel(state),
        stateClass: classMap[state] || 'j-chip',
        participants: participants,
        summaryRows: summaryRows,
        modeLabel: util.modeLabel(detail.publication.rule && detail.publication.rule.mode),
        ruleText: util.ruleSummary(detail.publication.rule),
        canScore: !!detail.canScore,
        titleText: (snapshot.eventName || '赛事项目') + ' · ' + (snapshot.phaseName || '阶段'),
        battleLabel: '第 ' + (Number(snapshot.battleIndex) + 1) + ' 场 · 计分轮 ' + ((snapshot.roundIndex || 0) + 1),
        returnReason: card && card.status === 'returned' ? card.returnReason : ''
      })
    } catch (err) {
      this.setData({ loading: false, errorText: util.errorText(err) })
      if (err && err.needLogin) util.showError(err)
    }
  },

  onBack() {
    util.backOr('/packages/judge/pages/workbench/workbench')
  },

  onOpenScore() {
    if (!this.data.canScore) return
    wx.navigateTo({
      url: '/packages/judge/pages/score/score?taskId=' + encodeURIComponent(this.taskId)
    })
  },

  onRetry() {
    this.load()
  }
})
