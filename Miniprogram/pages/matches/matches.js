const api = require('../../utils/api')
const cache = require('../../utils/cache')
const format = require('../../utils/format')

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
    errorText: ''
  },

  onLoad() {
    this.load(1)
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
    // 只有「首页 + 无搜索词」才用缓存：搜索结果和翻页不适合缓存
    const useCache = isFirst && !keyword && !fromPull

    if (useCache) {
      const cached = cache.get(cache.KEYS.matches)
      if (cached && cached.data && Array.isArray(cached.data.items)) {
        // 有缓存：立即渲染，不再显示整屏「正在加载」
        this.setData({
          items: cached.data.items.map(normalizeMatch),
          total: cached.data.total || cached.data.items.length,
          page: 1,
          lastPage: cached.data.lastPage || 1,
          loading: false,
          loadingMore: false,
          errorText: ''
        })
        if (cached.fresh) return
      } else {
        this.setData({ loading: true, errorText: '' })
      }
    } else if (isFirst) {
      this.setData({ loading: true, errorText: '' })
    } else {
      this.setData({ loadingMore: true })
    }

    api
      .getMatches(params)
      .then((res) => {
        const list = ((res && res.data) || []).map(normalizeMatch)
        const pagination = (res && res.pagination) || {}
        if (useCache) {
          cache.set(cache.KEYS.matches, {
            items: (res && res.data) || [],
            total: pagination.total || list.length,
            lastPage: pagination.lastPage || 1
          })
        }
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
        // 已经有内容时静默失败，不把列表换成报错页
        if (this.data.items.length > 0) {
          this.setData({ loading: false, loadingMore: false })
          return
        }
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
    this.load(1, true)
  },

  onTapMatch(event) {
    wx.navigateTo({ url: '/pages/match-detail/match-detail?id=' + event.currentTarget.dataset.id })
  }
})
