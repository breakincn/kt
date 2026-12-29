const api = require('../../utils/api')
const format = require('../../utils/format')
const session = require('../../utils/session')
const config = require('../../utils/config')
const ui = require('../../utils/ui')

// 兼容服务端返回字符串或值对象（如 { value } / { _value }），避免展示成 [object Object]
function normalizeUsername(value) {
  if (!value) return ''
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'object') {
    const picked = value.value || value._value || value.username || ''
    return typeof picked === 'string' ? picked.trim() : ''
  }
  return String(value).trim()
}

Page({
  data: {
    isLoggedIn: false,
    role: '',
    roleLabel: '',
    username: '',
    avatarInitial: '开',
    isPlayer: false,
    canJudge: false,
    canReview: false,
    isTenantAdmin: false,
    loading: false,
    errorText: '',
    athlete: null,
    athleteForm: {
      nickname: '',
      club: '',
      country: '',
      artPhoto: ''
    },
    savingAthlete: false,
    cloudEnv: '',
    cloudService: '',
    cloudServiceInput: ''
  },

  onLoad() {
    const cloudEnv = config.getCloudEnv()
    const cloudService = config.getCloudService()
    this.setData({
      cloudEnv: cloudEnv,
      cloudService: cloudService,
      cloudServiceInput: cloudService
    })
  },

  onShow() {
    const cloudEnv = config.getCloudEnv()
    const cloudService = config.getCloudService()
    const s = session.getSession()
    if (!s) {
      this.userId = ''
      this.setData({
        isLoggedIn: false,
        role: '',
        roleLabel: '',
        username: '',
        avatarInitial: '开',
        isPlayer: false,
        canJudge: false,
        canReview: false,
        isTenantAdmin: false,
        athlete: null,
        cloudEnv: cloudEnv,
        cloudService: cloudService,
        cloudServiceInput: cloudService
      })
      return
    }
    const isPlayer = session.isPlayer(s.role)
    this.setData({
      isLoggedIn: true,
      role: s.role,
      roleLabel: session.roleLabel(s.role),
      isPlayer: isPlayer,
      canJudge: session.isJudge(s.role),
      canReview: session.isReviewer(s.role),
      isTenantAdmin: session.isTenantAdmin(s.role),
      cloudEnv: cloudEnv,
      cloudService: cloudService,
      cloudServiceInput: cloudService
    })
    if (this.userId !== s.userId) {
      this.userId = s.userId
      this.loadProfile()
    } else if (this.data.username) {
      this.setData({ avatarInitial: format.firstChar(this.data.username) })
    }
  },

  loadProfile() {
    const s = session.getSession()
    if (!s) return
    this.setData({ loading: true, errorText: '' })
    api
      .getAccount()
      .then((res) => {
        const username = normalizeUsername(res && res.username) || normalizeUsername(s.account) || '已登录用户'
        this.setData({ username: username, avatarInitial: format.firstChar(username) })
      })
      .catch((err) => {
        const fallback = normalizeUsername(s.account) || '已登录用户'
        this.setData({ username: fallback, avatarInitial: format.firstChar(fallback) })
        if (err && err.needLogin) return
      })
      .then(() => {
        if (!session.isPlayer(s.role)) {
          this.setData({ loading: false })
          return null
        }
        return api
          .getAthlete()
          .then((athlete) => {
            const exists = athlete && athlete.id ? athlete : null
            this.setData({
              athlete: exists,
              athleteForm: {
                nickname: (exists && exists.nickname) || '',
                club: (exists && exists.clubName) || '',
                country: (exists && exists.country) || '',
                artPhoto: (exists && exists.artPhoto) || ''
              },
              loading: false
            })
          })
          .catch((err) => {
            this.setData({
              loading: false,
              errorText: format.mapServerMessage(err && err.message)
            })
          })
      })
  },

  onAthleteInput(event) {
    const field = event.currentTarget.dataset.field
    if (!field) return
    const patch = {}
    patch['athleteForm.' + field] = event.detail.value
    this.setData(patch)
  },

  async onSaveAthlete() {
    if (this.data.savingAthlete) return
    const form = this.data.athleteForm
    const nickname = String(form.nickname || '').trim()
    if (!nickname) {
      ui.toast('请填写昵称 / 艺名')
      return
    }
    this.setData({ savingAthlete: true })
    try {
      await api.updateAthlete({
        nickname: nickname,
        club: String(form.club || '').trim() || null,
        country: String(form.country || '').trim() || null,
        artPhoto: String(form.artPhoto || '').trim() || null
      })
      ui.toast('运动员资料已保存', 'success')
      this.loadProfile()
    } catch (err) {
      ui.showError(err)
    } finally {
      this.setData({ savingAthlete: false })
    }
  },

  onCloudServiceInput(event) {
    this.setData({ cloudServiceInput: event.detail.value })
  },

  onSaveCloudService() {
    const saved = config.setCloudService(this.data.cloudServiceInput)
    if (!saved) {
      ui.toast('服务名只能是小写字母、数字和 -，且以字母开头，最多 20 位')
      return
    }
    this.setData({ cloudService: saved, cloudServiceInput: saved })
    ui.toast('服务名称已保存')
  },

  onGoLogin() {
    wx.navigateTo({ url: '/pages/login/login' })
  },

  onOpenWorkbench() {
    wx.navigateTo({ url: '/packages/judge/pages/workbench/workbench' })
  },

  onOpenAdminPublish() {
    wx.navigateTo({ url: '/packages/judge/pages/admin-publish/admin-publish' })
  },

  onOpenAdvancement() {
    wx.navigateTo({ url: '/packages/judge/pages/advancement/advancement' })
  },

  onOpenScheduleManage() {
    wx.navigateTo({ url: '/packages/admin/pages/schedule-manage/schedule-manage' })
  },

  async onLogout() {
    const ok = await ui.confirm('确定退出当前账号吗？', '退出登录')
    if (!ok) return
    try {
      await api.signOut()
    } catch (e) {
      // 令牌已失效时忽略登出接口错误
    }
    session.clearSession()
    this.userId = ''
    getApp().globalData.currentApplication = null
    getApp().globalData.applicationsDirty = true
    wx.reLaunch({ url: '/pages/login/login' })
  }
})
