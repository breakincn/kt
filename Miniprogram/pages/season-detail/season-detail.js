const api = require('../../utils/api')
const format = require('../../utils/format')
const hero = require('../../utils/hero')

function parseIntro(raw) {
  if (!raw) return ''
  const text = String(raw).trim()
  if (!text) return ''
  try {
    const parsed = JSON.parse(text)
    if (Array.isArray(parsed)) {
      const lines = parsed
        .map(function (node) {
          if (typeof node === 'string') return node
          if (node && typeof node === 'object') return node.content || node.text || ''
          return ''
        })
        .filter(Boolean)
      return lines.join('\n')
    }
    if (parsed && typeof parsed === 'object') {
      return String(parsed.content || parsed.text || '')
    }
  } catch (e) {
    // 非 JSON，按纯文本处理
  }
  return text
}

function normalizeMatch(match) {
  return {
    id: match.id,
    name: match.name || '未命名赛事',
    visual: match.visual || '',
    initial: format.firstChar(match.name),
    dateText: format.formatDateRange(match.competitionStartFrom, match.competitionEndAt),
    statusLabel: format.matchStatusLabel(match.status)
  }
}

Page({
  data: {
    loading: true,
    errorText: '',
    season: null,
    introText: '',
    matches: [],
    // 横幅高度按图片原始比例自适应，初始用下限避免图片未加载时塌陷
    heroHeight: hero.HERO_MIN_HEIGHT_RPX,
    heroBroken: false
  },

  onLoad(options) {
    this.seasonId = options.id || ''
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

  onPullDownRefresh() {
    this.load(true)
  },

  load(fromPull) {
    if (!this.seasonId) {
      this.setData({ loading: false, errorText: '缺少赛季 ID' })
      return
    }
    this.setData({ loading: true, errorText: '' })
    Promise.all([
      api.getSeason(this.seasonId),
      api.getSeasonIntroduction(this.seasonId).catch(function () {
        return null
      }),
      api.getMatches({ seasonId: this.seasonId, perPage: 50, currentPage: 1 }).catch(function () {
        return { data: [] }
      })
    ])
      .then((results) => {
        const season = results[0] || {}
        const intro = results[1] || {}
        const matchResult = results[2] || {}
        this.setData({
          loading: false,
          heroBroken: false,
          season: {
            id: season.id,
            name: season.name || '未命名赛季',
            visual: season.visual || '',
            initial: format.firstChar(season.name),
            dateText: format.formatDate(season.createdAt)
          },
          introText: parseIntro(intro.content),
          matches: (matchResult.data || []).map(normalizeMatch)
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

  onTapMatch(event) {
    wx.navigateTo({ url: '/pages/match-detail/match-detail?id=' + event.currentTarget.dataset.id })
  }
})
