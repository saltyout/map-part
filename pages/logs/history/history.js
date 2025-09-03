const app = getApp();

Page({
  data: {
    // 导航相关坐标（默认值，实际从location页面传递）
    startLat: '',
    startLng: '',
    endLat: '',
    endLng: '',
    // 导航路线数据
    polyline: [],
    // 导航信息
    distance: '',
    duration: '',
    // 地图配置
    scale: 14,
    isLoading: true,
    // 导航方式选择
    navType: 'driving' // driving/walking/transit
  },

  onLoad(options) {
    // 接收从location页面传递的坐标参数
    if (options.startLat && options.startLng && options.endLat && options.endLng) {
      this.setData({
        startLat: parseFloat(options.startLat),
        startLng: parseFloat(options.startLng),
        endLat: parseFloat(options.endLat),
        endLng: parseFloat(options.endLng)
      }, () => {
        this.getNavigationRoute();
      });
    } else {
      wx.showToast({
        title: '参数错误',
        icon: 'none',
        duration: 2000
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 2000);
    }
  },

  // 获取导航路线
  getNavigationRoute() {
    const { startLat, startLng, endLat, endLng, navType } = this.data;
    // const key = 'SOOBZ-UNTR5-S25IC-I4AYO-6VPRZ-MHFAO'; // 与location页面一致的密钥
    const key = 'OK2BZ-TU46B-QLMUI-J3MUO-WEPM6-DGF4R';

    function decodePolyline(coors) {
      const kr = 1000000
      let points = []
      for (let i = 2; i < coors.length; i++) {
        coors[i] = coors[i - 2] + coors[i] / kr
      }
      for (let i = 0; i < coors.length; i += 2) {
        points.push({
          latitude: coors[i],
          longitude: coors[i + 1]
        })
      }
      return points
    }

    wx.request({
      url: `https://apis.map.qq.com/ws/direction/v1/${navType}/`,
      method: 'GET',
      data: {
        from: `${startLat},${startLng}`,
        to: `${endLat},${endLng}`,
        key: key,
        output: 'json'
      },
      success: (res) => {
          try {
            if (navType === 'driving') {
              const coors = res.data.result.routes[0].polyline
              // 需要先解压 coors
              const points = decodePolyline(coors)

              this.setData({
                polyline: [{
                  points: points,
                  color: "#FF0000DD",
                  width: 4
                }]
              })
              this.setData({
              distance: this.formatDistance(res.data.result.routes[0].distance),
              duration: this.formatDuration(res.data.result.routes[0].duration)
            });
            } else if (navType === 'walking') {
              const coors = res.data.result.routes[0].polyline
              const points = decodePolyline(coors)

              this.setData({
                polyline: [{
                  points: points,
                  color: "#00FF00DD",
                  width: 4
                }]
              })
              this.setData({
              distance: this.formatDistance(res.data.result.routes[0].distance),
              duration: this.formatDuration(res.data.result.routes[0].duration)
            });
            } else if (navType === 'transit') {
              const segments = res.data.result.routes[0].segments;
              let allPoints = [];
              segments.forEach(segment => {
                if (segment.polyline) {
                  const coors = segment.polyline;
                  const points = decodePolyline(coors);
                  allPoints = allPoints.concat(points);
                }
              });
              this.setData({
                polyline: [{
                  points: allPoints,
                  color: "#0000FFDD",
                  width: 4
                }]
              });
              this.setData({
              distance: this.formatDistance(res.data.result.routes[0].distance),
              duration: this.formatDuration(res.data.result.routes[0].duration)
            });
            }
          } catch (e) {
            console.error('解析路线失败:', e, res.data.message);
            wx.showToast({
              title: '解析路线失败',
              icon: 'none'
            });
          }
        this.setData({ isLoading: false });
          
        },
      fail: (err) => {
        console.error('请求路线失败:', err);
        wx.showToast({
          title: '请求路线失败',
          icon: 'none'
        });
        this.setData({ isLoading: false });
      }
    });
  },

  // 格式化距离显示
  formatDistance(distance) {
    if (distance < 1000) {
      return `${distance}米`;
    }
    return `${(distance / 1000).toFixed(1)}公里`;
  },

  // 格式化时间显示
  formatDuration(duration) {
    const minutes = Math.ceil(duration / 60);
    if (minutes < 60) {
      return `${minutes}分钟`;
    }
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}小时${mins}分钟`;
  },

  // 切换导航方式
  changeNavType(e) {
    const type = e.currentTarget.dataset.type;
    if (type !== this.data.navType) {
      this.setData({
        navType: type,
        isLoading: true
      }, () => {
        this.getNavigationRoute();
      });
    }
  },

  // 调用腾讯地图APP导航
  openMapNavigation() {
    const { startLat, startLng, endLat, endLng } = this.data;
    
    wx.openLocation({
      latitude: endLat,
      longitude: endLng,
      name: '目的地',
      address: '导航终点',
      scale: 14,
      success: () => {
        console.log('打开地图成功');
      },
      fail: (err) => {
        console.error('打开地图失败', err);
        wx.showToast({
          title: '请安装地图应用',
          icon: 'none'
        });
      }
    });
  },

  // 返回上一页
  goBack() {
    wx.navigateBack();
  }
});
    