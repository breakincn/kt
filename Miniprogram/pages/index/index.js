const session = require('../../utils/session')

Page({
  onLoad() {
    const s = session.getSession()
    if (s && session.isOfficiating(s.role)) {
      wx.reLaunch({ url: '/packages/judge/pages/workbench/workbench' })
      return
    }
    if (s) {
      wx.switchTab({ url: '/pages/seasons/seasons' })
    } else {
      wx.redirectTo({ url: '/pages/login/login' })
    }
  }
})
