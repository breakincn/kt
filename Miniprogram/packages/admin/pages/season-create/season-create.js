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
    form: { name: '', logo: '', visual: '' }
  },

  onLoad() {
    nav.guardTenantAdmin(this)
  },

  onInput(event) {
    const field = event.currentTarget.dataset.field
    this.setData({ ['form.' + field]: event.detail.value })
  },

  async onSubmit() {
    if (this.data.saving) return
    const payload = admin.buildSeasonPayload(this.data.form)
    if (!payload.name) {
      ui.toast('请填写赛季名称')
      return
    }
    this.setData({ saving: true })
    try {
      await api.createSeason(payload)
      ui.toast('赛季已创建', 'success')
      setTimeout(function () {
        nav.backOr('/pages/seasons/seasons')
      }, 500)
    } catch (err) {
      ui.showError(err)
    }
    this.setData({ saving: false })
  }
})
