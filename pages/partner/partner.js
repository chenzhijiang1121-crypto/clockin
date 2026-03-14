// pages/partner/partner.js
const app = getApp()
const { db } = require('../../utils/db.js')

Page({
  data: {
    partnerId: null,
    partnerInput: '',
    partner: null,
    partnerItems: [],
    partnerCheckedCount: 0,
    partnerTotalCount: 0,
    partnerRecords: [],
    myDays: 0,
    myPercent: 0,
    partnerPercent: 0,
    myPoints: 0,
    partnerPoints: 0,
    myPointsPercent: 0,
    partnerPointsPercent: 0,
    motivationText: ''
  },

  onLoad() {
    this.loadPartnerInfo()
    this.loadMyDays()
    this.loadMotivation()
  },

  onShow() {
    if (this.data.partnerId) {
      this.loadPartnerData()
    }
  },

  // 绑定搭档输入
  onPartnerInput(e) {
    this.setData({
      partnerInput: e.detail.value
    })
  },

  // 绑定搭档
  async bindPartner() {
    const partnerId = this.data.partnerInput.trim()
    if (!partnerId) {
      wx.showToast({
        title: '请输入搭档ID',
        icon: 'none'
      })
      return
    }

    try {
      // 验证搭档ID是否存在
      const partner = await db.getUserById(partnerId)
      if (!partner) {
        wx.showToast({
          title: '搭档ID不存在',
          icon: 'none'
        })
        return
      }

      // 保存搭档ID
      await db.savePartnerId(partnerId)
      app.setPartnerId(partnerId)

      this.setData({
        partnerId: partnerId,
        partner: partner
      })

      this.loadPartnerData()

      wx.showToast({
        title: '绑定成功',
        icon: 'success'
      })
    } catch (error) {
      console.error('绑定搭档失败', error)
      wx.showToast({
        title: '绑定失败，请重试',
        icon: 'none'
      })
    }
  },

  // 解绑搭档
  async unbindPartner() {
    wx.showModal({
      title: '确认解绑',
      content: '确定要解绑当前搭档吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await db.removePartnerId()
            app.setPartnerId(null)

            this.setData({
              partnerId: null,
              partner: null,
              partnerRecords: [],
              partnerItems: []
            })

            wx.showToast({
              title: '已解绑',
              icon: 'success'
            })
          } catch (error) {
            console.error('解绑失败', error)
            wx.showToast({
              title: '解绑失败',
              icon: 'none'
            })
          }
        }
      }
    })
  },

  // 加载搭档信息
  loadPartnerInfo() {
    const partnerId = app.getPartnerId()
    if (partnerId) {
      this.setData({ partnerId })
      this.loadPartnerData()
    }
  },

  // 加载搭档数据
  async loadPartnerData() {
    if (!this.data.partnerId) return

    try {
      const partner = await db.getUserById(this.data.partnerId)
      const partnerRecords = await db.getRecordsByUserId(this.data.partnerId)

      // 获取搭档的今日打卡事项（测试搭档使用默认事项）
      let partnerItems = []
      if (this.data.partnerId === '123456') {
        // 测试搭档默认事项
        partnerItems = [
          { id: 1, name: '早起打卡', checked: true, points: 5, checkTime: '07:30' },
          { id: 2, name: '运动30分钟', checked: true, points: 10, checkTime: '08:00' },
          { id: 3, name: '阅读1小时', checked: false, points: 15 },
          { id: 4, name: '喝水8杯', checked: true, points: 5, checkTime: '12:00' }
        ]
      }

      // 计算今日完成数
      const checkedCount = partnerItems.filter(item => item.checked).length

      // 判断今日是否打卡及状态
      const today = new Date()
      const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
      const todayRecord = partnerRecords.find(r => r.date === dateStr)

      let todayStatus = 'none'
      if (todayRecord) {
        todayStatus = todayRecord.isComplete ? 'complete' : 'partial'
      }

      partner.todayStatus = todayStatus
      partner.totalPoints = partner.totalPoints || 0

      this.setData({
        partner: partner,
        partnerRecords: partnerRecords,
        partnerItems: partnerItems,
        partnerCheckedCount: checkedCount,
        partnerTotalCount: partnerItems.length,
        partnerPoints: partner.totalPoints || 0
      })

      this.calculatePercent()
    } catch (error) {
      console.error('加载搭档数据失败', error)
    }
  },

  // 加载我的打卡天数和积分
  async loadMyDays() {
    try {
      const stats = await db.getStatistics()
      const totalPoints = db.getTotalPoints()
      this.setData({
        myDays: stats.totalDays || 0,
        myPoints: totalPoints
      })
      this.calculatePercent()
    } catch (error) {
      console.error('加载我的数据失败', error)
    }
  },

  // 计算百分比
  calculatePercent() {
    const myDays = this.data.myDays || 0
    const partnerDays = this.data.partner?.totalDays || 0
    const maxDays = Math.max(myDays, partnerDays, 1)

    const myPoints = this.data.myPoints || 0
    const partnerPoints = this.data.partnerPoints || 0
    const maxPoints = Math.max(myPoints, partnerPoints, 1)

    this.setData({
      myPercent: (myDays / maxDays) * 100,
      partnerPercent: (partnerDays / maxDays) * 100,
      myPointsPercent: (myPoints / maxPoints) * 100,
      partnerPointsPercent: (partnerPoints / maxPoints) * 100
    })
  },

  // 加载激励语
  loadMotivation() {
    const motivations = [
      '一起坚持，互相监督！',
      '每一天的积累都是进步！',
      '你比昨天更强大！',
      '坚持就是胜利！',
      '打卡是一种习惯，坚持是一种态度！'
    ]
    const randomIndex = Math.floor(Math.random() * motivations.length)
    this.setData({
      motivationText: motivations[randomIndex]
    })
  },

  onShareAppMessage() {
    return {
      title: '邀请一起打卡',
      path: `/pages/index/index?inviteId=${app.globalData.partnerId}`
    }
  }
})
