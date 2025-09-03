Page({
  data: {
    addressList: [],
    show_addtab: false,
  },
  
  goToLocation() {
    wx.navigateBack();
  },

  goToEdit(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/edit/edit?id=${id}`,
    });
  },

  goToAdd() {
    this.setData({ show_addtab: true });
  },

  handleFormSubmit(e) {
    const formData = e.detail;
    // 更新数据列表
    this.setData({ 
      addressList: [...this.data.addressList, formData] 
    });
    // 存储到本地
    wx.setStorageSync('addressList', this.data.addressList);
    console.log('新增后安全区域数据：', this.data.addressList);
    wx.showToast({ title: '安全区域添加成功', icon: 'success' });
    this.setData({ show_addtab: false });
  },
  
  handleBackWithoutSubmit() {
    this.setData({ show_addtab: false });
  },

  onLoad() {
    const loadaddressList = wx.getStorageSync('addressList') || [
      {
        id: 1,
        region: "浙江省 杭州市 西湖区 三墩镇",
        tag: "安全区1",
        address: "浙江大学紫金港校区紫云学园",
        distance: "5km",
        distanceValue: 5000,
        latitude: 30.30741,
        longitude: 120.07495
      },
      {
        id: 2,
        region: "浙江省 杭州市 西湖区 三墩镇",
        tag: "安全区2",
        address: "浙江大学紫金港校区云峰学园",
        distance: "8km",
        distanceValue: 8000,
        latitude: 30.30841,
        longitude: 120.07595
      }
    ];
    this.setData({ addressList: loadaddressList });
    wx.setStorageSync('addressList', this.data.addressList);
    console.log('安全区域数据：', this.data.addressList);
  }
});
    
    