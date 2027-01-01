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
    form: {
      name: '',
      logo: '',
      visual: '',
      startFromDate: admin.defaultDate(),
      startFromTime: '09:00',
      endAtDate: admin.defaultDate(),
      endAtTime: '18:00'
    }
  },

  onLoad() {
    nav.guardTenantAdmin(this)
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

  async onSubmit() {
    if (this.data.saving) return
    const form = this.data.form
    const payload = admin.buildSeasonPayload(form)
    if (!payload.name) {
      ui.toast('请填写赛季名称')
      return
    }
    if (!payload.startFrom || !payload.endAt) {
      ui.toast('请选择赛季开始与结束时间')
      return
    }
    if (!admin.isStartBeforeEnd(form.startFromDate, form.startFromTime, form.endAtDate, form.endAtTime)) {
      ui.toast('赛季结束时间不能早于开始时间')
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
