// pages/ranking/ranking.js
const app = getApp()
const { db } = require('../../utils/db.js')

Page({
  data: {
    rankList: [],
    myRank: null,
    myDays: 0
  },

  onLoad() {
    this.loadRanking()
  },

  onShow() {
    this.loadRanking()
  },

  // 加载排行榜
  async loadRanking() {
    try {
      // 获取当前用户信息
      const userId = app.globalData.userInfo?.id
      const myStats = await db.getStatistics()

      // 获取所有用户排名
      const ranking = await db.getRanking()
      const myRank = ranking.findIndex(user => user.id === userId) + 1

      // 格式化排名数据
      const rankList = ranking.map((user, index) => ({
        ...user,
        rank: index + 1,
        isMe: user.id === userId
      }))

      this.setData({
        rankList,
        myRank: myRank || null,
        myDays: myStats.totalDays || 0
      })
    } catch (error) {
      console.error('加载排行榜失败', error)
    }
  },

  onShareAppMessage() {
    return {
      title: '查看打卡排行榜',
      path: '/pages/index/index'
    }
  }
})
