try {
  require('@tencent-ai/workbuddy-analytics').init({ applicationId: '__WORKBUDDY_APPLICATION_ID__' })
} catch (_) {}

App({
  globalData: {
    appName: '开跳 Breaking 选手端',
    currentApplication: null,
    applicationsDirty: true
  },
  onLaunch() {
    // wx.cloud.callContainer 调用前必须初始化一次微信云开发/云托管能力（可填空环境）
    try {
      if (wx.cloud && typeof wx.cloud.init === 'function') {
        wx.cloud.init({ traceUser: true })
      }
    } catch (e) {
      // 基础库过低或环境不支持时忽略，请求层会给出明确提示
    }
  }
})
