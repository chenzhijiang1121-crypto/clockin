// pages/statistics/statistics.js
const app = getApp()
const { db } = require('../../utils/db.js')

Page({
  data: {
    totalDays: 0,
    streakDays: 0,
    maxStreakDays: 0,
    currentYear: new Date().getFullYear(),
    currentMonth: new Date().getMonth() + 1,
    weekdays: ['日', '一', '二', '三', '四', '五', '六'],
    calendarDays: [],
    monthDays: 0,
    missedDays: 0,
    monthRate: 0,
    allRecords: [],
    showDayDetail: false,
    selectedDate: '',
    dayDetail: null
  },

  onLoad() {
    this.initData()
  },

  // 初始化数据
  initData() {
    this.loadStatistics()
    this.generateCalendar()
    this.loadMonthStats()
    this.loadAllRecords()
  },

  // 加载统计数据
  async loadStatistics() {
    try {
      const stats = await db.getStatistics()
      this.setData({
        totalDays: stats.totalDays || 0,
        streakDays: stats.streakDays || 0,
        maxStreakDays: stats.maxStreakDays || 0
      })
    } catch (error) {
      console.error('加载统计数据失败', error)
    }
  },

  // 生成日历
  async generateCalendar() {
    const { currentYear, currentMonth } = this.data
    const today = new Date()

    // 获取当月第一天和最后一天
    const firstDay = new Date(currentYear, currentMonth - 1, 1)
    const lastDay = new Date(currentYear, currentMonth, 0)
    const daysInMonth = lastDay.getDate()

    // 获取当月第一天是星期几
    const firstDayOfWeek = firstDay.getDay()

    // 获取当月的打卡记录
    const records = await db.getMonthRecords(currentYear, currentMonth)

    // 构建打卡记录映射
    const recordMap = {}
    records.forEach(r => {
      recordMap[r.date] = r
    })

    // 生成日历数组
    const calendarDays = []

    // 填充空白（上个月的日期）
    for (let i = 0; i < firstDayOfWeek; i++) {
      calendarDays.push({
        day: '',
        date: null,
        checked: false,
        isComplete: false,
        today: false,
        future: false,
        completedCount: 0,
        totalCount: 0
      })
    }

    // 填充当月日期
    for (let i = 1; i <= daysInMonth; i++) {
      const dateStr = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(i).padStart(2, '0')}`
      const record = recordMap[dateStr]
      const isToday = today.getFullYear() === currentYear && today.getMonth() + 1 === currentMonth && today.getDate() === i
      const isFuture = new Date(currentYear, currentMonth - 1, i) > today

      // 如果是未来的日期，强制标记为未打卡
      if (isFuture) {
        calendarDays.push({
          day: i,
          date: dateStr,
          checked: false,
          isComplete: false,
          today: isToday,
          future: true,
          completedCount: 0,
          totalCount: 0
        })
      } else {
        calendarDays.push({
          day: i,
          date: dateStr,
          checked: !!record,
          isComplete: record ? record.isComplete : false,
          today: isToday,
          future: false,
          completedCount: record ? record.completedCount || 0 : 0,
          totalCount: record ? record.totalCount || 0 : 0,
          items: record ? record.items : []
        })
      }
    }

    this.setData({ calendarDays })
  },

  // 上个月
  prevMonth() {
    let { currentYear, currentMonth } = this.data
    currentMonth--
    if (currentMonth < 1) {
      currentMonth = 12
      currentYear--
    }
    this.setData({ currentYear, currentMonth })
    this.generateCalendar()
    this.loadMonthStats()
  },

  // 下个月
  nextMonth() {
    let { currentYear, currentMonth } = this.data
    const today = new Date()

    // 不能查看未来月份
    if (currentYear > today.getFullYear() || (currentYear === today.getFullYear() && currentMonth > today.getMonth() + 1)) {
      return
    }

    currentMonth++
    if (currentMonth > 12) {
      currentMonth = 1
      currentYear++
    }
    this.setData({ currentYear, currentMonth })
    this.generateCalendar()
    this.loadMonthStats()
  },

  // 点击日期
  async onDayClick(e) {
    const date = e.currentTarget.dataset.date
    if (!date) return

    const calendarDays = this.data.calendarDays
    const dayInfo = calendarDays.find(d => d.date === date)

    if (dayInfo && dayInfo.checked) {
      // 如果当天有打卡记录，获取详细信息
      const dayRecord = await db.getDayRecord(date)

      this.setData({
        showDayDetail: true,
        selectedDate: date,
        dayDetail: dayRecord || {
          isComplete: dayInfo.isComplete,
          completedCount: dayInfo.completedCount,
          totalCount: dayInfo.totalCount,
          items: dayInfo.items || []
        }
      })
    } else {
      wx.showToast({
        title: date + ' 无打卡记录',
        icon: 'none'
      })
    }
  },

  // 隐藏日期详情
  hideDayDetail() {
    this.setData({
      showDayDetail: false,
      selectedDate: '',
      dayDetail: null
    })
  },

  // 加载月度统计
  async loadMonthStats() {
    const { currentYear, currentMonth } = this.data
    const today = new Date()
    const currentDay = today.getDate()

    try {
      const records = await db.getMonthRecords(currentYear, currentMonth)
      const monthDays = records.length

      // 计算当前月已过的天数
      let passedDays = currentMonth - 1 === today.getMonth() ? currentDay : new Date(currentYear, currentMonth, 0).getDate()
      const missedDays = passedDays - monthDays
      const monthRate = passedDays > 0 ? Math.round((monthDays / passedDays) * 100) : 0

      this.setData({
        monthDays,
        missedDays,
        monthRate
      })
    } catch (error) {
      console.error('加载月度统计失败', error)
    }
  },

  // 加载全部记录
  async loadAllRecords() {
    try {
      const records = await db.getAllRecords()
      const formattedRecords = records.map(r => ({
        ...r,
        day: new Date(r.date).getDate(),
        month: new Date(r.date).getMonth() + 1
      }))

      this.setData({
        allRecords: formattedRecords
      })
    } catch (error) {
      console.error('加载全部记录失败', error)
    }
  },

  onShareAppMessage() {
    return {
      title: '我的打卡统计',
      path: '/pages/index/index'
    }
  }
})
