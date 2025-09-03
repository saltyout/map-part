// app.js
App({
  onLaunch() {
    // 保留原有的本地存储能力代码
    const logs = wx.getStorageSync('logs') || []
    logs.unshift(Date.now())
    wx.setStorageSync('logs', logs)

    // 保留原有的登录代码
    wx.login({
      success: res => {
        // 发送 res.code 到后台换取 openId, sessionKey, unionId
      }
    })

    // 初始化 LeanCloud SDK
    this.initLeanCloud();
    
    // 初始化腾讯地图SDK
    this.initMapSDK();
  },
  
  // 初始化 LeanCloud
  initLeanCloud() {
    const AV = require('./libs/av-weapp-min.js');
    AV.init({
      appId: "MdrBAX2Xvpvt63UURiGFayMZ-gzGzoHsz",
      appKey: "RY8QQ4Mhslp9hiSRHpNzRhuA",
      serverURL: "https://mdrbax2x.lc-cn-n1-shared.com"
    });
    // 将 AV 实例挂载到全局，方便其他页面调用
    this.globalData.AV = AV;
  },
  
  // 腾讯地图SDK初始化方法
  initMapSDK() {
    // 引入SDK核心类（确保文件路径正确）
    const QQMapWX = require('./libs/qqmap-wx-jssdk.min.js');
    // 实例化API核心类（已填入你的腾讯地图密钥）
    this.qqMap = new QQMapWX({
      key: 'RWFBZ-HJ3KT-K22XI-VOOUJ-EUF33-7JFKE' 
      // key: '2XQBZ-IQBKQ-2AX5P-2LK4L-JXNQ5-KDBGM'
    });
  },

  // 全局数据（整合原有数据和LeanCloud实例）
  globalData: {
    userInfo: null,
    AV: null // 用于存储 LeanCloud 实例
  }
});