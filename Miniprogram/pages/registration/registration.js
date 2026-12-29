const api = require('../../utils/api')
const format = require('../../utils/format')
const session = require('../../utils/session')
const ui = require('../../utils/ui')

const PHONE_REG = /^1[3-9]\d{9}$/

Page({
  data: {
    loading: true,
    errorText: '',
    forbidden: false,
    activityId: '',
    eventName: '',
    eventMeta: '',
    regTimeText: '',
    checkInTimeText: '',
    feeText: '',
    statusLabel: '',
    statusCls: '',
    statusOpen: false,
    form: {
      name: '',
      phone: '',
      idCard: '',
      emergency: ''
    },
    teams: [],
    teamNames: [],
    teamPickerIndex: 0,
    teamLabel: '',
    formError: '',
    submitting: false
  },

  onLoad(options) {
    this.activityId = options.activityId || ''
    this.setData({ activityId: this.activityId })

    const s = session.getSession()
    if (!s) {
      wx.redirectTo({ url: '/pages/login/login' })
      return
    }
    if (!session.isPlayer(s.role)) {
      this.setData({
        loading: false,
        forbidden: true,
        errorText: '仅选手账号可以提交报名，当前账号角色为「' + session.roleLabel(s.role) + '」。'
      })
      return
    }
    const lastPhone = wx.getStorageSync('tb_last_phone') || ''
    this.setData({ 'form.phone': lastPhone })
    this.load()
  },

  load() {
    if (!this.activityId) {
      this.setData({ loading: false, errorText: '缺少活动 ID，无法报名' })
      return
    }
    this.setData({ loading: true, errorText: '' })
    let activityCache = null
    api
      .getActivity(this.activityId)
      .then((activity) => {
        activityCache = activity || {}
        return Promise.all([
          api.getEvent(activityCache.eventId).catch(function () {
            return {}
          }),
          api.getAthlete().catch(function () {
            return null
          })
        ])
      })
      .then((results) => {
        const event = results[0] || {}
        const athlete = results[1] && results[1].id ? results[1] : null
        const status = format.registrationStatus(activityCache.registrationDateSpan)
        const metaParts = []
        if (event.type) metaParts.push(format.eventTypeLabel(event.type))
        if (event.style) metaParts.push(format.styleLabel(event.style))

        const patch = {
          loading: false,
          eventName: event.name || '未命名项目',
          eventMeta: metaParts.join(' · '),
          regTimeText: format.formatSpan(activityCache.registrationDateSpan),
          checkInTimeText: format.formatSpan(activityCache.checkInDateSpan),
          feeText: format.paymentText(activityCache.payment),
          statusLabel: status.label,
          statusCls: status.cls,
          statusOpen: status.open,
          athleteId: athlete ? athlete.id : '',
          'form.name': (athlete && athlete.nickname) || this.data.form.name || ''
        }
        this.setData(patch)

        if (event.type === 'crew') {
          this.loadTeams()
        }
      })
      .catch((err) => {
        this.setData({ loading: false, errorText: format.mapServerMessage(err.message) })
      })
  },

  loadTeams() {
    Promise.all([
      api.getOwnedTeams().catch(function () {
        return []
      }),
      api.getJoinedTeams().catch(function () {
        return []
      })
    ]).then((results) => {
      const merged = []
      const seen = {}
      ;[].concat(results[0] || [], results[1] || []).forEach(function (team) {
        if (team && team.id && !seen[team.id]) {
          seen[team.id] = true
          merged.push({ id: team.id, name: team.name || '未命名队伍' })
        }
      })
      if (!merged.length) return
      const teamNames = ['不使用队伍（以个人身份报名）'].concat(
        merged.map(function (team) {
          return team.name
        })
      )
      this.setData({
        teams: merged,
        teamNames: teamNames,
        teamPickerIndex: 0,
        teamLabel: teamNames[0]
      })
    })
  },

  onInput(event) {
    const field = event.currentTarget.dataset.field
    if (!field) return
    const patch = {}
    patch['form.' + field] = event.detail.value
    this.setData(patch)
  },

  onTeamChange(event) {
    const index = Number(event.detail.value) || 0
    this.setData({
      teamPickerIndex: index,
      teamLabel: this.data.teamNames[index] || ''
    })
  },

  validate() {
    const form = this.data.form
    const name = String(form.name || '').trim()
    const phone = String(form.phone || '').trim()
    const idCard = String(form.idCard || '').trim()
    const emergency = String(form.emergency || '').trim()
    if (!name) return '请填写真实姓名'
    if (name.length > 50) return '姓名长度不能超过 50 个字符'
    if (!phone) return '请填写手机号'
    if (!PHONE_REG.test(phone)) return '手机号格式不正确，请填写 11 位大陆手机号'
    if (idCard && !/^[0-9Xx]{15,18}$/.test(idCard)) return '身份证号格式不正确（15-18 位）'
    if (emergency && emergency.length > 50) return '紧急联系人信息过长'
    return ''
  },

  async onSubmit() {
    if (this.data.submitting) return
    if (!this.data.statusOpen) {
      ui.toast(this.data.statusLabel === '未开始' ? '报名尚未开始' : '报名已截止')
      return
    }
    const formError = this.validate()
    if (formError) {
      this.setData({ formError: formError })
      return
    }
    this.setData({ formError: '', submitting: true })
    const form = this.data.form
    const name = String(form.name).trim()
    const phone = String(form.phone).trim()
    const idCard = String(form.idCard || '').trim()
    const emergency = String(form.emergency || '').trim()

    try {
      let athleteId = this.data.athleteId
      if (!athleteId) {
        await api.updateAthlete({ nickname: name, club: null, country: null, artPhoto: null })
        const athlete = await api.getAthlete()
        athleteId = athlete && athlete.id ? athlete.id : ''
      }
      if (!athleteId) {
        throw { message: '未找到运动员档案，请稍后重试' }
      }

      let representId = athleteId
      const picked = Number(this.data.teamPickerIndex) || 0
      if (picked > 0 && this.data.teams[picked - 1]) {
        representId = this.data.teams[picked - 1].id
      }

      const payload = {
        basic: {
          name: name,
          phone: phone,
          representId: representId
        },
        profiles: [
          {
            name: name,
            phone: phone,
            idCard: idCard || null,
            emergency: emergency || null,
            idCardPhoto: null,
            insurance: null,
            athleteId: athleteId
          }
        ]
      }

      await api.submitApplication(this.activityId, payload)
      wx.setStorageSync('tb_last_phone', phone)
      getApp().globalData.applicationsDirty = true
      wx.showToast({ title: '报名提交成功', icon: 'success', duration: 1200 })
      setTimeout(function () {
        wx.switchTab({ url: '/pages/applications/applications' })
      }, 900)
    } catch (err) {
      if (err && err.businessCode === api.ROLE_NOT_MATCH) {
        this.setData({ formError: '当前账号不是选手角色，无法提交报名' })
      } else {
        this.setData({ formError: format.mapServerMessage(err && err.message) })
      }
    } finally {
      this.setData({ submitting: false })
    }
  },

  onBack() {
    wx.navigateBack({ fail: function () { wx.switchTab({ url: '/pages/seasons/seasons' }) } })
  }
})
