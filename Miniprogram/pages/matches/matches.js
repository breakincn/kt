const api = require('../../utils/api')
const format = require('../../utils/format')
const session = require('../../utils/session')

function normalizeMatch(match) {
  return {
    id: match.id,
    name: match.name || '未命名赛事',
    visual: match.visual || '',
    initial: format.firstChar(match.name),
    seasonName: (match.season && match.season.name) || '',
    dateText: format.formatDateRange(match.competitionStartFrom, match.competitionEndAt),
    statusLabel: format.matchStatusLabel(match.status)
  }
}

Page({
  data: {
    keyword: '',
    items: [],
    total: 0,
    page: 1,
    lastPage: 1,
    loading: true,
    loadingMore: false,
    errorText: '',
    isTenantAdmin: false
  },

  onLoad() {
    this.load(1)
  },

  onShow() {
    const s = session.getSession()
    this.setData({ isTenantAdmin: !!s && session.isTenantAdmin(s.role) })
  },

  onPullDownRefresh() {
    this.load(1, true)
  },

  onReachBottom() {
    if (this.data.loading || this.data.loadingMore) return
    if (this.data.page >= this.data.lastPage) return
    this.load(this.data.page + 1)
  },

  onKeywordInput(event) {
    const value = event.detail.value
    this.setData({ keyword: value })
    if (this.searchTimer) clearTimeout(this.searchTimer)
    this.searchTimer = setTimeout(() => {
      this.load(1)
    }, 450)
  },

  onSearchConfirm() {
    if (this.searchTimer) clearTimeout(this.searchTimer)
    this.load(1)
  },

  onClearKeyword() {
    if (this.searchTimer) clearTimeout(this.searchTimer)
    this.setData({ keyword: '' })
    this.load(1)
  },

  load(page, fromPull) {
    const keyword = this.data.keyword.trim()
    const params = { perPage: 20, currentPage: page }
    if (keyword) params.name = keyword
    const isFirst = page === 1
    if (isFirst) {
      this.setData({ loading: true, errorText: '' })
    } else {
      this.setData({ loadingMore: true })
    }
    api
      .getMatches(params)
      .then((res) => {
        const list = ((res && res.data) || []).map(normalizeMatch)
        const pagination = (res && res.pagination) || {}
        this.setData({
          items: isFirst ? list : this.data.items.concat(list),
          total: pagination.total || list.length,
          page: pagination.currentPage || page,
          lastPage: pagination.lastPage || 1,
          loading: false,
          loadingMore: false,
          errorText: ''
        })
      })
      .catch((err) => {
        this.setData({
          loading: false,
          loadingMore: false,
          errorText: format.mapServerMessage(err.message)
        })
      })
      .then(() => {
        if (fromPull) wx.stopPullDownRefresh()
      })
  },

  onRetry() {
    this.load(1)
  },

  onTapMatch(event) {
    wx.navigateTo({ url: '/pages/match-detail/match-detail?id=' + event.currentTarget.dataset.id })
  },

  onCreateMatch() {
    wx.navigateTo({ url: '/packages/admin/pages/match-create/match-create' })
  }
})
