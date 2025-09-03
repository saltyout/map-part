// components/add_newarea/add_newarea.js
// 引入腾讯地图SDK
const QQMapWX = require('../../../../libs/qqmap-wx-jssdk.min.js');

// 初始化地图API
const qqmapsdk = new QQMapWX({
  key: 'SOOBZ-UNTR5-S25IC-I4AYO-6VPRZ-MHFAO' // 腾讯地图API key
});

Component({
  /**
   * 组件的属性列表
   */
  properties: {
    title: {
      type: String,
      value: '信息录入'
    }
  },

  /**
   * 组件的初始数据
   */
  data: {
    regionArray: [],
    formData: {
      id: null,
      region: "",
      tag: "",
      address: "",
      distance: "",
      latitude: null,
      longitude: null
    },
    // 地址推荐相关数据
    suggestions: [],
    showSuggestions: false,
    isSearching: false
  },

  /**
   * 组件的方法列表
   */
  methods: {
    onFieldInput(e) {
      const field = e.currentTarget.dataset.field;
      const value = e.detail.value;
      
      this.setData({
        [`formData.${field}`]: value
      });
      
      // 当输入地址时，触发推荐搜索
      if (field === 'address' && value.trim().length >= 2) {
        this.searchPlaceSuggestion(value);
      } else if (field === 'address' && value.trim().length === 0) {
        // 清空输入时隐藏推荐列表
        this.setData({
          suggestions: [],
          showSuggestions: false
        });
      }
    },

    onRegionChange(e) {
      const regionArr = e.detail.value;
      this.setData({
        'formData.region': regionArr.join(' '),
        regionArray: regionArr
      });
    },

    /**
     * 调用腾讯地图周边推荐API获取地址建议
     */
    searchPlaceSuggestion(keyword) {
      // 如果有省市区信息，组合起来作为搜索范围
      const { region } = this.data.formData;
      let boundary = '';
      
      if (region) {
        const regionParts = region.split(' ');
        // 城市级别的边界限制
        if (regionParts.length >= 2) {
          boundary = `region(${regionParts[1]},0)`;
        }
      }
      
      this.setData({ isSearching: true });
      
      qqmapsdk.getSuggestion({
        keyword: keyword,
        region: region ? region.split(' ')[0] : '', // 省份级别限制
        boundary: boundary,
        success: (res) => {
          this.setData({
            suggestions: res.data || [],
            showSuggestions: res.data && res.data.length > 0,
            isSearching: false
          });
        },
        fail: (err) => {
          console.error('地址推荐失败：', err);
          this.setData({
            suggestions: [],
            showSuggestions: false,
            isSearching: false
          });
          if (err.status === 110) {
            wx.showToast({ title: 'API密钥错误', icon: 'none' });
          } else if (err.status === 311) {
            wx.showToast({ title: '关键词为空', icon: 'none' });
          } else {
            wx.showToast({ title: '获取地址推荐失败', icon: 'none' });
          }
        }
      });
    },

    /**
     * 选择推荐的地址
     */
    selectSuggestion(e) {
      const selected = e.currentTarget.dataset.item;
      if (selected) {
        // 更新表单数据
        this.setData({
          'formData.address': selected.title,
          'formData.latitude': selected.location.lat,
          'formData.longitude': selected.location.lng,
          suggestions: [],
          showSuggestions: false
        });
        
        // 如果没有选择区域，自动填充区域信息
        if (!this.data.formData.region && selected.ad_info) {
          const adInfo = selected.ad_info;
          const region = `${adInfo.province} ${adInfo.city} ${adInfo.district}`;
          this.setData({
            'formData.region': region,
            regionArray: [adInfo.province, adInfo.city, adInfo.district]
          });
        }
      }
    },

    /**
     * 验证距离格式并转换为米
     */
    validateDistance() {
      const { distance } = this.data.formData;
      if (!distance) {
        return { valid: false, message: '请输入距离' };
      }
      
      // 提取数字部分
      const num = parseFloat(distance);
      if (isNaN(num) || num <= 0) {
        return { valid: false, message: '请输入有效的距离' };
      }
      
      // 检查单位
      if (distance.includes('km')) {
        return { valid: true, value: num * 1000 }; // 转换为米
      } else if (distance.includes('m')) {
        return { valid: true, value: num };
      } else {
        return { valid: false, message: '请输入带单位的距离（如5km或1000m）' };
      }
    },

    /**
     * 提交表单处理
     */
    async submitForm() {
      const data = this.data.formData;
      
      // 表单验证
      if (!data.id) {
        wx.showToast({ title: 'ID不能为空', icon: 'none' });
        return;
      }
      if (!data.region) {
        wx.showToast({ title: '请选择区域', icon: 'none' });
        return;
      }
      if (!data.address) {
        wx.showToast({ title: '请输入或选择详细地址', icon: 'none' });
        return;
      }
      if (!data.tag) {
        wx.showToast({ title: '请输入标签', icon: 'none' });
        return;
      }
      if (!data.latitude || !data.longitude) {
        wx.showToast({ title: '请选择推荐的地址', icon: 'none' });
        return;
      }
      
      // 验证距离
      const distanceCheck = this.validateDistance();
      if (!distanceCheck.valid) {
        wx.showToast({ title: distanceCheck.message, icon: 'none' });
        return;
      }
      
      try {
        // 处理表单数据
        const formData = {
          ...data,
          // 存储距离（米）用于地图绘制
          distanceValue: distanceCheck.value
        };
        
        // 提交数据给父组件
        this.triggerEvent('submit', formData);
      } catch (error) {
        wx.showToast({ title: error, icon: 'none' });
      }
    },
    
    backwithoutsubmit() {
      this.triggerEvent('backwithoutsubmit');
    }
  }
})
    
    
    