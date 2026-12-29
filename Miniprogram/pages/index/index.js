const session = require('../../utils/session')

Page({
  onLoad() {
    const s = session.getSession()
    if (s && session.isOfficiating(s.role)) {
      wx.reLaunch({ url: '/packages/judge/pages/workbench/workbench' })
      return
    }
    // 未登录也可先浏览赛季 / 赛事 / 项目详情，仅在报名等需要身份的动作上再引导登录
    wx.switchTab({ url: '/pages/seasons/seasons' })
  }
})
