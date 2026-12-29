const api = require('../../utils/api')
const session = require('../../utils/session')
const ui = require('../../utils/ui')
const format = require('../../utils/format')
const config = require('../../utils/config')

function getWxCode() {
  return new Promise(function (resolve, reject) {
    wx.login({
      success: function (res) {
        if (res.code) {
          resolve(res.code)
        } else {
          reject({ message: '微信登录失败，未获取到登录凭证' })
        }
      },
      fail: function () {
        reject({ message: '微信登录已取消或失败' })
      }
    })
  })
}

Page({
  data: {
    mode: 'wechat',
    panel: '',
    account: '',
    password: '',
    bindAccount: '',
    bindPassword: '',
    regUsername: '',
    regPassword: '',
    staffCode: '',
    loading: false,
    errorText: '',
    hintText: '',
    cloudEnv: '',
    cloudService: '',
    cloudServiceInput: '',
    showCloudInfo: false,
    showServer: false
  },

  onLoad() {
    const cloudEnv = config.getCloudEnv()
    const cloudService = config.getCloudService()
    this.setData({
      cloudEnv: cloudEnv,
      cloudService: cloudService,
      cloudServiceInput: cloudService,
      showCloudInfo: config.isDevOrTrial()
    })
  },

  onInput(event) {
    const field = event.currentTarget.dataset.field
    if (!field) return
    const patch = {}
    patch[field] = event.detail.value
    this.setData(patch)
  },

  switchMode(event) {
    const mode = event.currentTarget.dataset.mode
    this.setData({ mode: mode, panel: '', errorText: '', hintText: '' })
  },

  openPanel(event) {
    this.setData({ panel: event.currentTarget.dataset.panel, errorText: '', hintText: '' })
  },

  closePanel() {
    this.setData({ panel: '', errorText: '', hintText: '' })
  },

  toggleServer() {
    this.setData({ showServer: !this.data.showServer })
  },

  saveCloudService() {
    const saved = config.setCloudService(this.data.cloudServiceInput)
    if (!saved) {
      ui.toast('服务名只能是小写字母、数字和 -，且以字母开头，最多 20 位')
      return
    }
    this.setData({ cloudService: saved, cloudServiceInput: saved, showServer: false })
    ui.toast('服务名称已保存')
  },

  emptyToNull(value) {
    const text = String(value || '').trim()
    return text ? text : null
  },

  onLoginSuccess(result, accountLabel) {
    session.saveSession(
      Object.assign({}, result, {
        account: accountLabel || ''
      })
    )
    getApp().globalData.applicationsDirty = true
    ui.toast('登录成功', 'success')
    if (session.isOfficiating(result && result.role)) {
      setTimeout(function () {
        wx.reLaunch({ url: '/packages/judge/pages/workbench/workbench' })
      }, 250)
      return
    }
    setTimeout(function () {
      const pages = getCurrentPages()
      if (pages.length > 1) {
        wx.navigateBack({
          delta: 1,
          fail: function () {
            wx.switchTab({ url: '/pages/seasons/seasons' })
          }
        })
      } else {
        wx.switchTab({ url: '/pages/seasons/seasons' })
      }
    }, 350)
  },

  async onWechatQuickLogin() {
    if (this.data.loading) return
    this.setData({ loading: true, errorText: '', hintText: '' })
    try {
      const code = await getWxCode()
      const result = await api.wechatQuickLogin(code)
      this.onLoginSuccess(result, '')
    } catch (err) {
      if (err.businessCode === api.NO_WECHAT_USER || err.businessCode === api.USER_NOT_FOUND) {
        this.setData({
          panel: 'signup',
          hintText: '当前微信还没有绑定选手账号，请先注册，或绑定你已注册的账号。'
        })
      } else {
        this.setData({ errorText: format.mapServerMessage(err.message) })
      }
    } finally {
      this.setData({ loading: false })
    }
  },

  async submitBind() {
    if (this.data.loading) return
    const account = this.data.bindAccount.trim()
    const password = this.data.bindPassword
    if (!account || !password) {
      this.setData({ errorText: '请填写已注册的账号和密码' })
      return
    }
    this.setData({ loading: true, errorText: '' })
    try {
      const code = await getWxCode()
      const result = await api.wechatBind(code, account, password)
      this.onLoginSuccess(result, account)
    } catch (err) {
      this.setData({ errorText: format.mapServerMessage(err.message) })
    } finally {
      this.setData({ loading: false })
    }
  },

  async submitSignup() {
    if (this.data.loading) return
    const username = this.data.regUsername.trim()
    const password = this.data.regPassword
    if (username.length < 2) {
      this.setData({ errorText: '账号至少 2 个字符' })
      return
    }
    if (password.length < 6) {
      this.setData({ errorText: '密码至少 6 位' })
      return
    }
    this.setData({ loading: true, errorText: '' })
    try {
      const code = await getWxCode()
      const result = await api.wechatSignUp(code, username, password)
      this.onLoginSuccess(result, username)
    } catch (err) {
      this.setData({ errorText: format.mapServerMessage(err.message) })
    } finally {
      this.setData({ loading: false })
    }
  },

  async submitCodeLogin() {
    if (this.data.loading) return
    const code = this.data.staffCode.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
    if (code.length !== 8) {
      this.setData({ errorText: '请输入 8 位工作人员登录码' })
      return
    }
    this.setData({ loading: true, errorText: '' })
    try {
      const result = await api.codeLogin(code)
      this.onLoginSuccess(result, '工作人员')
    } catch (err) {
      this.setData({ errorText: format.mapServerMessage(err.message) })
    } finally {
      this.setData({ loading: false })
    }
  },

  async submitAccountLogin() {
    if (this.data.loading) return
    const account = this.data.account.trim()
    const password = this.data.password
    if (!account || !password) {
      this.setData({ errorText: '请输入账号和密码' })
      return
    }
    this.setData({ loading: true, errorText: '' })
    try {
      const result = await api.login(account, password)
      this.onLoginSuccess(result, account)
    } catch (err) {
      this.setData({ errorText: format.mapServerMessage(err.message) })
    } finally {
      this.setData({ loading: false })
    }
  }
})
