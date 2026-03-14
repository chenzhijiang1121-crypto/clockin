App({
  globalData: {
    userInfo: null,
    partnerId: null,
    db: null
  },

  onLaunch() {
    // 初始化数据库
    this.initDatabase();

    // 检查提醒通知权限
    this.checkNotificationPermission();

    // 设置定时提醒
    this.setReminder();
  },

  // 初始化SQLite数据库
  initDatabase() {
    const that = this;
    wx.request({
      url: 'https://your-server.com/api/init-db',
      method: 'POST',
      success(res) {
        console.log('数据库初始化成功', res);
        that.globalData.db = res.data.db;
      }
    });
  },

  // 检查通知权限
  checkNotificationPermission() {
    wx.getSetting({
      success(res) {
        if (!res.authSetting['scope.subscribeMessage']) {
          wx.authorize({
            scope: 'scope.subscribeMessage',
            success() {
              console.log('订阅消息授权成功');
            }
          });
        }
      }
    });
  },

  // 设置提醒
  setReminder() {
    // 设置每天9点的提醒
    const now = new Date();
    const reminderTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 0, 0);

    if (now > reminderTime) {
      reminderTime.setDate(reminderTime.getDate() + 1);
    }

    console.log('提醒时间:', reminderTime);
  },

  // 获取用户信息
  getUserInfo() {
    return this.globalData.userInfo;
  },

  // 设置用户信息
  setUserInfo(userInfo) {
    this.globalData.userInfo = userInfo;
  },

  // 获取搭档ID
  getPartnerId() {
    return this.globalData.partnerId;
  },

  // 设置搭档ID
  setPartnerId(partnerId) {
    this.globalData.partnerId = partnerId;
  }
});
