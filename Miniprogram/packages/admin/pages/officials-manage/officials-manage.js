const api = require('../../../../utils/api')
const judgeApi = require('../../../../utils/judge-api')
const format = require('../../../../utils/format')
const ui = require('../../../../utils/ui')
const admin = require('../../common/admin')
const nav = require('../../common/nav')

function collectLoginCodes(setup) {
  const codes = {}
  const staff = (setup && setup.staff) || {}
  ;(staff.judges || []).concat(staff.reviewers || []).forEach(function (person) {
    if (person && person.officialId && person.loginCode) codes[person.officialId] = person.loginCode
  })
  return codes
}

Page({
  data: {
    loading: true,
    forbidden: false,
    errorText: '',
    saving: false,
    deletingId: '',
    matchId: '',
    matchLabel: '',
    matches: [],
    matchNames: [],
    matchPickerIndex: 0,
    groups: [],
    functionOptions: admin.OFFICIAL_FUNCTION_OPTIONS,
    functionIndex: 2,
    form: { name: '', title: '', country: 'CHN', functionType: 'judge' }
  },

  onLoad(options) {
    if (!nav.guardTenantAdmin(this)) return
    this.matchId = (options && options.matchId) || ''
    if (this.matchId) {
      this.loadMatches()
      this.load()
      return
    }
    this.loadMatches(true)
  },

  loadMatches(pickFirst) {
    api
      .getMatches({ perPage: 50, currentPage: 1 })
      .then((res) => {
        const list = (res && res.data) || []
        const names = list.map(function (match) {
          return match.name || '未命名赛事'
        })
        let index = 0
        if (this.matchId) {
          const found = list.findIndex(function (match) {
            return match.id === this.matchId
          }, this)
          if (found >= 0) index = found
        }
        this.setData({
          matches: list,
          matchNames: names,
          matchPickerIndex: index,
          matchLabel: names[index] || ''
        })
        if (pickFirst && list.length && !this.matchId) {
          this.matchId = list[0].id
          this.load()
        } else if (!list.length) {
          this.setData({ loading: false, errorText: '暂无可管理的赛事，请先创建赛事' })
        }
      })
      .catch((err) => {
        this.setData({ loading: false, errorText: format.mapServerMessage(err.message) })
      })
  },

  async load() {
    this.setData({ loading: true, errorText: '' })
    try {
      const results = await Promise.all([
        api.getMatchOfficials(this.matchId),
        judgeApi.getAdminSetup(this.matchId).catch(function () {
          return null
        })
      ])
      const codes = collectLoginCodes(results[1])
      const groups = admin.groupOfficials(results[0]).map(function (group) {
        return {
          type: group.type,
          label: group.label,
          items: group.items.map(function (item) {
            return {
              id: item.id,
              name: item.name || '未命名',
              title: item.title,
              country: item.country,
              loginCode: codes[item.id] || ''
            }
          })
        }
      })
      this.setData({ loading: false, groups: groups })
    } catch (err) {
      this.setData({ loading: false, errorText: format.mapServerMessage(err.message) })
    }
  },

  onRetry() {
    if (this.matchId) this.load()
    else this.loadMatches(true)
  },

  onMatchChange(event) {
    const index = Number(event.detail.value) || 0
    const match = this.data.matches[index]
    if (!match) return
    this.matchId = match.id
    this.setData({ matchPickerIndex: index, matchLabel: this.data.matchNames[index] || '' })
    this.load()
  },

  onInput(event) {
    const field = event.currentTarget.dataset.field
    this.setData({ ['form.' + field]: event.detail.value })
  },

  onFunctionChange(event) {
    const index = Number(event.detail.value) || 0
    this.setData({ functionIndex: index, 'form.functionType': this.data.functionOptions[index].value })
  },

  async onSubmit() {
    if (this.data.saving || !this.matchId) return
    const payload = admin.buildOfficialPayload(this.data.form)
    if (!payload.name) {
      ui.toast('请填写姓名')
      return
    }
    if (!payload.country) {
      ui.toast('请填写国家 / 地区')
      return
    }
    this.setData({ saving: true })
    try {
      await api.createOfficial(this.matchId, payload)
      ui.toast('官员已添加', 'success')
      this.setData({ 'form.name': '', 'form.title': '' })
      this.load()
    } catch (err) {
      ui.showError(err)
    }
    this.setData({ saving: false })
  },

  async onDelete(event) {
    const id = event.currentTarget.dataset.id
    if (!id || this.data.deletingId) return
    const confirmed = await ui.confirm('删除后该官员将不再出现在本赛事名单中，确定删除？', '删除官员')
    if (!confirmed) return
    this.setData({ deletingId: id })
    try {
      await api.deleteOfficial(id)
      ui.toast('已删除', 'success')
      this.load()
    } catch (err) {
      ui.showError(err)
    }
    this.setData({ deletingId: '' })
  }
})
