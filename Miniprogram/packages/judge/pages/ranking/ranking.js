const judgeApi = require('../../../../utils/judge-api')
const session = require('../../../../utils/session')
const util = require('../../common/util')

Page({
  data: {
    loading: true,
    refreshing: false,
    errorText: '',
    matchId: '',
    rankings: []
  },

  onLoad(options) {
    const s = session.getSession()
    if (!s || !session.isOfficiating(s.role)) {
      wx.reLaunch({ url: '/pages/login/login' })
      return
    }
    this.matchId = (options && options.matchId) || ''
    this.setData({ matchId: this.matchId })
    if (!this.matchId) {
      this.setData({ loading: false, errorText: '缺少赛事 ID，请从工作台进入' })
    }
  },

  onShow() {
    if (this.matchId) this.load(false)
  },

  async load(silent) {
    if (this.loadingRequest) return
    this.loadingRequest = true
    if (!silent) this.setData({ loading: true, errorText: '' })
    try {
      const list = await judgeApi.getRankings(this.matchId)
      const raw = Array.isArray(list) ? list : []
      const rankings = raw.map(function (item, index) {
        const rows = (item.rows || []).map(function (row) {
          return {
            key: row.groupMemberId || row.participantId || String(row.rank),
            rank: row.rank,
            name: row.name || '',
            bibNo: row.bibNo || '',
            scoreText: row.score === null || row.score === undefined ? '-' : String(row.score)
          }
        })
        const phaseTitle = item.eventName
          ? item.eventName + ' · ' + (item.phaseName || '阶段')
          : item.phaseName || item.phaseId || '阶段'
        const groupText =
          item.groupIndex === null || item.groupIndex === undefined
            ? ''
            : ' · 小组 ' + (Number(item.groupIndex) + 1)
        return {
          key: item.id || item.groupId || String(index),
          title: phaseTitle + groupText,
          version: item.version,
          lockedAtText: util.formatDateTime(item.lockedAt),
          rows: rows
        }
      })
      this.setData({ rankings: rankings, loading: false, refreshing: false })
    } catch (err) {
      this.setData({
        loading: false,
        refreshing: false,
        errorText: util.errorText(err)
      })
      if (err && err.needLogin) util.showError(err)
    } finally {
      this.loadingRequest = false
    }
  },

  onPullDown() {
    this.setData({ refreshing: true })
    this.load(true)
  },

  onRetry() {
    this.load(false)
  },

  onBack() {
    util.backOr('/packages/judge/pages/workbench/workbench')
  }
})
