// utils/db.js
// 数据库工具类

class Database {
  constructor() {
    this.storageKey = 'clockin_data'
    this.userKey = 'clockin_user'
    this.partnerKey = 'clockin_partner'
    this.itemsKey = 'clockin_items'
    this.initData()
  }

  // 初始化数据
  initData() {
    const data = wx.getStorageSync(this.storageKey) || {
      records: [],
      users: []
    }
    wx.setStorageSync(this.storageKey, data)

    // 初始化默认打卡事项
    const items = wx.getStorageSync(this.itemsKey)
    if (!items) {
      const defaultItems = [
        { id: 1, name: '早起打卡', checked: false, points: 5 },
        { id: 2, name: '运动30分钟', checked: false, points: 10 },
        { id: 3, name: '阅读1小时', checked: false, points: 15 },
        { id: 4, name: '喝水8杯', checked: false, points: 5 }
      ]
      wx.setStorageSync(this.itemsKey, defaultItems)
    }
  }

  // 获取所有数据
  getData() {
    return wx.getStorageSync(this.storageKey) || { records: [], users: [] }
  }

  // 保存数据
  saveData(data) {
    wx.setStorageSync(this.storageKey, data)
  }

  // ========== 打卡事项相关 ==========

  // 获取打卡事项列表
  getItems() {
    return wx.getStorageSync(this.itemsKey) || []
  }

  // 保存打卡事项列表
  saveItems(items) {
    wx.setStorageSync(this.itemsKey, items)
  }

  // 添加打卡事项
  addItem(item) {
    const items = this.getItems()
    item.id = Date.now()
    item.checked = false
    item.points = item.points || 5 // 默认积分为5
    items.push(item)
    this.saveItems(items)
    return item
  }

  // 获取累计积分
  getTotalPoints() {
    const data = this.getData()
    let totalPoints = 0
    data.records.forEach(record => {
      const items = this.getItems()
      // 计算当天完成事项的积分
      record.items?.forEach(item => {
        const itemConfig = items.find(i => i.id === item.id)
        totalPoints += itemConfig?.points || 5
      })
    })
    return totalPoints
  }

  // 更新打卡事项
  updateItem(itemId, updates) {
    const items = this.getItems()
    const index = items.findIndex(item => item.id === itemId)
    if (index !== -1) {
      items[index] = { ...items[index], ...updates }
      this.saveItems(items)
      return items[index]
    }
    return null
  }

  // 删除打卡事项
  deleteItem(itemId) {
    let items = this.getItems()
    items = items.filter(item => item.id !== itemId)
    this.saveItems(items)
  }

  // 重置所有事项的勾选状态（每次打卡前调用）
  resetItemsChecked() {
    const items = this.getItems()
    items.forEach(item => {
      item.checked = false
    })
    this.saveItems(items)
  }

  // ========== 打卡记录相关 ==========

  // 添加打卡记录
  async addRecord(record) {
    const data = this.getData()

    // 获取当前选中的事项
    const items = this.getItems()
    const checkedItems = items.filter(item => item.checked)

    record.items = checkedItems.map(item => ({
      id: item.id,
      name: item.name
    }))
    record.completedCount = checkedItems.length
    record.totalCount = items.length
    record.isComplete = checkedItems.length === items.length && items.length > 0

    data.records.unshift(record)
    this.saveData(data)

    // 重置事项勾选状态
    this.resetItemsChecked()

    return record
  }

  // 获取今日记录
  async getTodayRecord(date) {
    const data = this.getData()
    return data.records.find(r => r.date === date) || null
  }

  // 获取特定日期的打卡记录详情
  async getDayRecord(date) {
    const data = this.getData()
    const record = data.records.find(r => r.date === date) || null

    if (!record) {
      return null
    }

    return {
      id: record.id,
      date: record.date,
      time: record.time,
      location: record.location,
      isComplete: record.isComplete,
      completedCount: record.completedCount,
      totalCount: record.totalCount,
      items: record.items || [],
      allItems: record.items || []
    }
  }

  // 获取最近记录
  async getRecentRecords(limit = 10) {
    const data = this.getData()
    const records = data.records.slice(0, limit)
    return records.map(r => ({
      ...r,
      day: new Date(r.date).getDate(),
      month: new Date(r.date).getMonth() + 1
    }))
  }

  // 获取全部记录
  async getAllRecords() {
    const data = this.getData()
    return data.records
  }

  // 获取月度记录
  async getMonthRecords(year, month) {
    const data = this.getData()
    const monthStr = `${year}-${String(month).padStart(2, '0')}`
    return data.records.filter(r => r.date.startsWith(monthStr))
  }

  // 获取统计数据
  async getStatistics() {
    const data = this.getData()
    const records = data.records.sort((a, b) => new Date(b.date) - new Date(a.date))

    // 只计算完成所有事项的记录
    const completedRecords = records.filter(r => r.isComplete)
    const totalDays = completedRecords.length

    // 计算连续打卡天数
    let streakDays = 0
    let maxStreakDays = 0
    let currentStreak = 0

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    for (let i = 0; i < completedRecords.length; i++) {
      const recordDate = new Date(completedRecords[i].date)
      recordDate.setHours(0, 0, 0, 0)

      if (i === 0) {
        // 检查第一条记录是否是今天或昨天
        const yesterday = new Date(today)
        yesterday.setDate(yesterday.getDate() - 1)

        if (recordDate.getTime() === today.getTime() || recordDate.getTime() === yesterday.getTime()) {
          currentStreak = 1
        } else {
          break
        }
      } else {
        const prevDate = new Date(completedRecords[i - 1].date)
        prevDate.setHours(0, 0, 0, 0)

        const diffDays = (prevDate - recordDate) / (1000 * 60 * 60 * 24)
        if (diffDays === 1) {
          currentStreak++
        } else {
          break
        }
      }

      maxStreakDays = Math.max(maxStreakDays, currentStreak)
    }

    streakDays = maxStreakDays

    // 计算最长连续打卡（遍历所有记录）
    maxStreakDays = 0
    let tempStreak = 0
    for (let i = 0; i < completedRecords.length; i++) {
      if (i === 0) {
        tempStreak = 1
      } else {
        const prevDate = new Date(completedRecords[i - 1].date)
        const currDate = new Date(completedRecords[i].date)
        const diffDays = (prevDate - currDate) / (1000 * 60 * 60 * 24)

        if (diffDays === 1) {
          tempStreak++
        } else {
          maxStreakDays = Math.max(maxStreakDays, tempStreak)
          tempStreak = 1
        }
      }
      maxStreakDays = Math.max(maxStreakDays, tempStreak)
    }

    return {
      totalDays,
      streakDays,
      maxStreakDays
    }
  }

  // ========== 用户相关 ==========

  // 获取用户信息
  getUser() {
    return wx.getStorageSync(this.userKey) || null
  }

  // 保存用户信息
  async saveUser(user) {
    wx.setStorageSync(this.userKey, user)
    return user
  }

  // 根据ID获取用户
  async getUserById(userId) {
    const data = this.getData()
    const user = data.users.find(u => u.id === userId)
    if (user) return user

    // 测试搭档ID
    if (userId === '123456') {
      return {
        id: '123456',
        name: '测试搭档',
        totalDays: 30,
        streakDays: 5,
        maxStreakDays: 10,
        totalPoints: 350 // 测试搭档累计积分
      }
    }

    return null
  }

  // 获取搭档ID
  getPartnerId() {
    return wx.getStorageSync(this.partnerKey) || null
  }

  // 保存搭档ID
  async savePartnerId(partnerId) {
    wx.setStorageSync(this.partnerKey, partnerId)
    return partnerId
  }

  // 移除搭档ID
  async removePartnerId() {
    wx.removeStorageSync(this.partnerKey)
  }

  // 根据用户ID获取记录
  async getRecordsByUserId(userId) {
    // 如果是测试搭档，返回模拟数据
    if (userId === '123456') {
      const mockRecords = []
      const today = new Date()
      for (let i = 0; i < 10; i++) {
        const date = new Date(today)
        date.setDate(date.getDate() - i)
        mockRecords.push({
          id: Date.now() + i,
          date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
          time: '09:00',
          location: '位置信息',
          note: '',
          status: 'success',
          isComplete: true,
          completedCount: 4,
          totalCount: 4,
          day: date.getDate(),
          month: date.getMonth() + 1,
          items: [
            { id: 1, name: '早起打卡' },
            { id: 2, name: '运动30分钟' },
            { id: 3, name: '阅读1小时' },
            { id: 4, name: '喝水8杯' }
          ]
        })
      }
      return mockRecords
    }

    const data = this.getData()
    const records = data.records.slice(0, 10)
    return records.map(r => ({
      ...r,
      day: new Date(r.date).getDate(),
      month: new Date(r.date).getMonth() + 1
    }))
  }

  // 获取排行榜
  async getRanking() {
    // 排行榜数据
    const mockUsers = [
      { id: 'user1', name: '打卡达人', totalDays: 365 },
      { id: 'user2', name: '坚持者', totalDays: 280 },
      { id: 'user3', name: '努力中', totalDays: 200 },
      { id: 'user4', name: '新手', totalDays: 100 },
      { id: 'user5', name: '刚刚开始', totalDays: 30 }
    ]

    // 添加测试搭档到排行榜
    mockUsers.push({
      id: '123456',
      name: '测试搭档',
      totalDays: 30
    })

    // 获取当前用户的统计数据
    const stats = await this.getStatistics()
    const currentUser = this.getUser()

    if (currentUser) {
      // 检查当前用户是否已在列表中
      const existingIndex = mockUsers.findIndex(u => u.id === currentUser.id)
      if (existingIndex === -1) {
        mockUsers.push({
          id: currentUser.id,
          name: currentUser.name || '我',
          totalDays: stats.totalDays || 0
        })
      } else {
        mockUsers[existingIndex].totalDays = stats.totalDays || 0
      }
    }

    // 按打卡天数降序排序
    return mockUsers.sort((a, b) => b.totalDays - a.totalDays)
  }
}

// 导出数据库实例
const db = new Database()
module.exports = { db }
