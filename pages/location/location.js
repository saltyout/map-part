const app = getApp();
// 引入腾讯地图SDK
const QQMapWX = require('../../libs/qqmap-wx-jssdk.min.js');

// 初始化地图API
const qqmapsdk = new QQMapWX({
  key: 'SOOBZ-UNTR5-S25IC-I4AYO-6VPRZ-MHFAO' // 使用统一的API key
});

Page({
  data: {
    latitude: 30.2085,  // 浙江大学之江校区纬度
    longitude: 120.1371, // 浙江大学之江校区经度
    // 标记点：原有绑定用户（pin.png）+ 当前用户（pin2.png）
    markers: [
      {
        id: 1, // 绑定用户（浙江大学之江校区）
        latitude: 30.2085,  // 浙江大学之江校区纬度
        longitude: 120.1371, // 浙江大学之江校区经度
        iconPath: '/assets/pin.png',
        width: 30,
        height: 30
      },
      {
        id: 2, // 当前用户
        latitude: 30.2075,
        longitude: 120.1381,
        iconPath: '/assets/pin2.png',
        width: 30,
        height: 30
      }
    ],
    circles: [], // 安全区域圆形（从存储加载）
    isLoading: false,
    currentTab: 'location',
    distance: '计算中...',
    // 安全状态相关
    isInSafeArea: true, // 是否在安全区域内
    statusText: '安全区域内', // 状态文字
    statusColor: '#34C759', // 状态颜色（默认绿色）
    // 新增：警告弹窗相关
    showWarning: false,
    warningTimer: null
  },
  
  onShow() {
    // 页面每次显示时，重新加载安全区域数据
    this.loadSafeAreas();
  },
  
  onLoad() {
    this.setData({ isLoading: true });
    // 加载安全区域数据并绘制圆形
    this.loadSafeAreas();
    // 获取用户真实位置
    this.getUserLocation();
  },
  
  // 从本地存储加载安全区域并生成圆形
  loadSafeAreas() {
    const addressList = wx.getStorageSync('addressList') || [];
    console.log('加载安全区域数据:', addressList);
    
    // 生成地图圆形配置
    const circles = addressList.map((area, index) => {
      // 定义不同安全区的颜色（循环使用）
      const colors = [
        { border: '#FF0000DD', fill: '#FF000011' },
        { border: '#007AFFDD', fill: '#007AFF11' },
        { border: '#34C759DD', fill: '#34C75911' }
      ];
      const colorIndex = index % colors.length;
      
      return {
        id: area.id,
        latitude: area.latitude,
        longitude: area.longitude,
        color: colors[colorIndex].border,
        fillColor: colors[colorIndex].fill,
        radius: area.distanceValue || 500, // 使用转换后的米数
        strokeWidth: 2
      };
    });
    
    this.setData({ circles }, () => {
      // 数据加载完成后检查安全状态
      this.checkPinInSafeArea();
    });
  },

  // 获取用户真实位置
  getUserLocation() {
    wx.getLocation({
      type: 'gcj02', // 与腾讯地图坐标系一致
      success: (res) => {
        console.log('获取用户位置成功:', res);
        
        // 更新当前用户标记点
        const markers = [...this.data.markers];
        const userMarkerIndex = markers.findIndex(m => m.id === 2);
        if (userMarkerIndex > -1) {
          markers[userMarkerIndex] = {
            ...markers[userMarkerIndex],
            latitude: res.latitude,
            longitude: res.longitude
          };
        }

        // 更新地图中心为用户位置
        this.setData({
          latitude: res.latitude,
          longitude: res.longitude,
          markers,
          isLoading: false
        }, () => {
          this.calculateDistance();
          this.checkPinInSafeArea(); // 检查pin.png是否在安全区域内
        });
      },
      fail: (err) => {
        console.error('获取位置失败:', err);
        setTimeout(() => {
          this.setData({ isLoading: false });
        }, 1500);
        wx.showToast({ title: '获取位置失败，请检查权限', icon: 'none' });
      }
    });
  },

  // 计算与绑定用户的距离
  calculateDistance() {
    const { markers } = this.data;
    const userLoc = markers.find(m => m.id === 2); // 当前用户
    const targetLoc = markers.find(m => m.id === 1); // 绑定用户（pin.png）

    if (!userLoc || !targetLoc) {
      this.setData({ distance: '位置信息不全' });
      return;
    }

    // 调用腾讯地图驾车路线API计算距离
    qqmapsdk.direction({
      mode: 'driving',
      from: `${userLoc.latitude},${userLoc.longitude}`,
      to: `${targetLoc.latitude},${targetLoc.longitude}`,
      success: (res) => {
        if (res.status === 0 && res.result.routes.length) {
          const distance = res.result.routes[0].distance;
          this.setData({
            distance: distance < 1000
              ? `${distance}米`
              : `${(distance / 1000).toFixed(1)}公里`
          });
        } else {
          this.setData({ distance: "计算失败" });
        }
      },
      fail: () => {
        this.setData({ distance: "请求失败" });
      }
    });
  },

  // 检查pin.png（id=1的标记）是否在安全区域内
  checkPinInSafeArea() {
    const { circles, markers, isInSafeArea, warningTimer } = this.data;
    // 获取pin.png的位置
    const pinMarker = markers.find(m => m.id === 1);
    
    if (!pinMarker || circles.length === 0) {
      // 如果没有安全区域，默认标记为安全区域外
      this.setData({
        isInSafeArea: false,
        statusText: '安全区域外',
        statusColor: '#FF3B30' // 红色
      });
      return;
    }
    
    // 遍历所有安全区域判断pin是否在区域内
    let isInArea = false;
    for (let i = 0; i < circles.length; i++) {
      const circle = circles[i];
      
      // 计算两点之间的直线距离（米）
      const distance = this.calculatePointDistance(
        pinMarker.latitude, pinMarker.longitude,
        circle.latitude, circle.longitude
      );
      
      // 如果pin在安全区域内
      if (distance <= circle.radius) {
        isInArea = true;
        break;
      }
    }
    
    // 判断是否需要显示警告弹窗（从安全区域内变为安全区域外时）
    const shouldShowWarning = !isInArea && isInSafeArea;
    
    // 清除之前的定时器
    if (warningTimer) {
      clearTimeout(warningTimer);
    }
    
    // 显示警告弹窗并设置15秒后关闭
    if (shouldShowWarning) {
      this.setData({ showWarning: true });
      
      const timer = setTimeout(() => {
        this.setData({ showWarning: false, warningTimer: null });
      }, 15000); // 15秒后自动关闭
      
      this.setData({ warningTimer: timer });
    } else if (isInArea) {
      // 如果回到安全区域，关闭弹窗
      this.setData({ showWarning: false });
    }
    
    // 更新状态
    this.setData({
      isInSafeArea: isInArea,
      statusText: isInArea ? '安全区域内' : '安全区域外',
      statusColor: isInArea ? '#34C759' : '#FF3B30' // 绿色/红色
    });
  },

  // 计算两点之间的直线距离（米）
  calculatePointDistance(lat1, lng1, lat2, lng2) {
    const R = 6378137; // 地球半径(米)
    const radLat1 = lat1 * Math.PI / 180;
    const radLat2 = lat2 * Math.PI / 180;
    const a = radLat1 - radLat2;
    const b = lng1 * Math.PI / 180 - lng2 * Math.PI / 180;
    const s = 2 * Math.asin(Math.sqrt(
      Math.pow(Math.sin(a / 2), 2) +
      Math.cos(radLat1) * Math.cos(radLat2) * Math.pow(Math.sin(b / 2), 2)
    ));
    return s * R;
  },

  // 关闭警告弹窗
  closeWarning() {
    const { warningTimer } = this.data;
    if (warningTimer) {
      clearTimeout(warningTimer);
    }
    this.setData({ showWarning: false, warningTimer: null });
  },

  // 刷新定位
  refreshLocation() {
    this.setData({ 
      isLoading: true,
      distance: '重新计算中...'
    });
    // 重新加载安全区域（确保最新数据）
    this.loadSafeAreas();
    this.getUserLocation();
  },

  // 跳转安全区域设置页（修改：指向safety分包路径）
  returnToSafe() {
    wx.navigateTo({
      url: '/pages/safety/safe/safe'
    });
  },

  // 跳转历史记录页（修改：指向logs分包路径，保留参数传递逻辑）
  viewHistory() {
    const { markers } = this.data;
    const userLoc = markers.find(m => m.id === 2); // 当前用户位置
    const targetLoc = markers.find(m => m.id === 1); // 绑定用户位置
    
    // 确保有完整的位置信息再跳转
    if (userLoc && targetLoc) {
      wx.navigateTo({
        url: `/pages/logs/history/history?startLat=${userLoc.latitude}&startLng=${userLoc.longitude}&endLat=${targetLoc.latitude}&endLng=${targetLoc.longitude}`
      });
    } else {
      wx.showToast({
        title: '位置信息获取中',
        icon: 'none'
      });
    }
  },

  // Tab切换事件
  goToHome() {
    this.setData({ currentTab: 'home' });
    // 实际应用中添加跳转逻辑
  },
  goToFav() {
    this.setData({ currentTab: 'fav' });
    // 实际应用中添加跳转逻辑
  },
  goToUser() {
    this.setData({ currentTab: 'user' });
    // 实际应用中添加跳转逻辑
  },

  // 地图标记点点击事件
  onMarkerTap(e) {
    console.log('标记点被点击:', e);
  },

  // 地图圆形点击事件
  onCircleTap(e) {
    console.log('安全区域被点击:', e);
    const addressList = wx.getStorageSync('addressList') || [];
    const areaId = e.detail.circleId;
    const areaInfo = addressList.find(item => item.id == areaId);
    
    if (areaInfo) {
      wx.showModal({
        title: areaInfo.tag,
        content: `地址: ${areaInfo.address}\n范围: ${areaInfo.distance}`,
        showCancel: false
      });
    }
  }
});
