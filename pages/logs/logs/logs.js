Page({
  // 点击左上角返回箭头，跳转到location页面
  goToLocation() {
    wx.navigateBack();
  },

  // 点击编辑图标，跳转到对应edit页面（携带id区分不同区域）
  goToEdit(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/edit/edit?id=${id}`,
    });
  },

  // 点击新增按钮，跳转到add页面
  goToAdd() {
    wx.navigateTo({
      url: '/pages/add/add',
    });
  },

  // 页面加载时读取安全区域数据（可选，若需动态渲染）
  onLoad() {
    const safeAreas = require('../../data/safeAreas.json').safeAreas;
    console.log('安全区域数据：', safeAreas);
    // 可根据数据动态生成卡片（若前期是静态页面，此步骤可暂时忽略）
  }
});