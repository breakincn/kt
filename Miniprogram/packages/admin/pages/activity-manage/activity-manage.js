const api = require('../../../../utils/api')
const format = require('../../../../utils/format')
const ui = require('../../../../utils/ui')
const admin = require('../../common/admin')
const nav = require('../../common/nav')

function buildFieldOptions(form) {
  const fields = form.inputFields || []
  return admin.INPUT_FIELD_OPTIONS.map(function (option) {
    return {
      value: option.value,
      label: option.label,
      selected: fields.indexOf(option.value) >= 0,
      locked: admin.REQUIRED_INPUT_FIELDS.indexOf(option.value) >= 0
    }
  })
}

Page({
  data: {
    loading: true,
    forbidden: false,
    errorText: '',
    saving: false,
    eventId: '',
    eventName: '',
    matchId: '',
    activityId: '',
    form: admin.defaultActivityForm(),
    inputFieldOptions: []
  },

  onLoad(options) {
    if (!nav.guardTenantAdmin(this)) return
    const eventId = (options && options.eventId) || ''
    const matchId = (options && options.matchId) || ''
    this.setData({
      eventId: eventId,
      eventName: (options && options.eventName) || '',
      matchId: matchId
    })
    if (!eventId || !matchId) {
      this.setData({ loading: false, errorText: '请从「项目管理」进入报名设置' })
      return
    }
    this.load()
  },

  load() {
    this.setData({ loading: true, errorText: '' })
    api
      .getMatchActivities(this.data.matchId)
      .then((list) => {
        const found = admin.findActivityOfEvent(list, this.data.eventId)
        if (!found || !found.id) {
          const form = admin.defaultActivityForm()
          this.setData({
            loading: false,
            activityId: '',
            form: form,
            inputFieldOptions: buildFieldOptions(form)
          })
          return null
        }
        return api.getActivity(found.id).then((activity) => {
          const form = admin.activityFormFromServer(activity || found)
          this.setData({
            loading: false,
            activityId: found.id,
            form: form,
            inputFieldOptions: buildFieldOptions(form)
          })
          return null
        })
      })
      .catch((err) => {
        this.setData({ loading: false, errorText: format.mapServerMessage(err.message) })
      })
  },

  onRetry() {
    this.load()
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

  onToggleField(event) {
    const field = event.currentTarget.dataset.field
    if (admin.REQUIRED_INPUT_FIELDS.indexOf(field) >= 0) {
      ui.toast('真实姓名与手机号为必选项')
      return
    }
    const form = JSON.parse(JSON.stringify(this.data.form))
    const fields = form.inputFields || []
    const position = fields.indexOf(field)
    if (position >= 0) fields.splice(position, 1)
    else fields.push(field)
    form.inputFields = fields
    this.setData({ form: form, inputFieldOptions: buildFieldOptions(form) })
  },

  async onSubmit() {
    if (this.data.saving) return
    const error = admin.validateActivityForm(this.data.form)
    if (error) {
      ui.toast(error)
      return
    }
    this.setData({ saving: true })
    const payload = admin.buildActivityPayload(this.data.form, this.data.eventId)
    try {
      if (this.data.activityId) {
        await api.updateActivity(this.data.activityId, payload)
        ui.toast('报名配置已更新', 'success')
      } else {
        await api.createActivity(payload)
        ui.toast('报名活动已创建', 'success')
      }
      this.load()
    } catch (err) {
      ui.showError(err)
    }
    this.setData({ saving: false })
  }
})
