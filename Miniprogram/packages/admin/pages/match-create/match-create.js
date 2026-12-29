const api = require('../../../../utils/api')
const ui = require('../../../../utils/ui')
const admin = require('../../common/admin')
const nav = require('../../common/nav')

Page({
  data: {
    loading: false,
    forbidden: false,
    errorText: '',
    saving: false,
    seasons: [],
    seasonNames: ['不关联赛季'],
    seasonIndex: 0,
    form: {
      name: '',
      visual: '',
      startDate: '',
      startTime: '09:00',
      endDate: '',
      endTime: '18:00',
      address: '',
      seasonId: ''
    }
  },

  onLoad() {
    const today = admin.defaultDate()
    this.setData({ 'form.startDate': today, 'form.endDate': today })
    if (!nav.guardTenantAdmin(this)) return
    this.loadSeasons()
  },

  loadSeasons() {
    api
      .getSeasons({ perPage: 50, currentPage: 1 })
      .then((res) => {
        const list = (res && res.data) || []
        this.setData({
          seasons: list,
          seasonNames: ['不关联赛季'].concat(
            list.map(function (season) {
              return season.name || '未命名赛季'
            })
          )
        })
      })
      .catch(function () {
        // 赛季列表失败不阻塞创建赛事
      })
  },

  onInput(event) {
    const field = event.currentTarget.dataset.field
    this.setData({ ['form.' + field]: event.detail.value })
  },

  onDateChange(event) {
    const field = event.currentTarget.dataset.field
    this.setData({ ['form.' + field]: event.detail.value })
  },

  onTimeChange(event) {
    const field = event.currentTarget.dataset.field
    this.setData({ ['form.' + field]: event.detail.value })
  },

  onSeasonChange(event) {
    const index = Number(event.detail.value) || 0
    const season = this.data.seasons[index - 1]
    this.setData({ seasonIndex: index, 'form.seasonId': season ? season.id : '' })
  },

  async onSubmit() {
    if (this.data.saving) return
    const error = admin.validateMatchForm(this.data.form)
    if (error) {
      ui.toast(error)
      return
    }
    this.setData({ saving: true })
    try {
      await api.createMatch(admin.buildMatchPayload(this.data.form))
      ui.toast('赛事已创建', 'success')
      setTimeout(function () {
        nav.backOr('/pages/matches/matches')
      }, 500)
    } catch (err) {
      ui.showError(err)
    }
    this.setData({ saving: false })
  }
})
