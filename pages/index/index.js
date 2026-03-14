// pages/index/index.js
const app = getApp()
const { db } = require('../../utils/db.js')

Page({
  data: {
    totalDays: 0,
    streakDays: 0,
    canClockIn: true,
    currentTime: '',
    location: '',
    todayRecord: null,
    recentRecords: [],
    items: [],
    checkedCount: 0,
    totalCount: 0,
    checkedItems: [],
    showDialog: false,
    showEditDialog: false,
    newItemName: '',
    newItemPoints: 5,
    editingItemId: null,
    editingItemName: '',
    editingItemPoints: 5,
    lastTapId: null,
    lastTapTime: 0,
    touchStartX: 0,
    totalPoints: 0
  },

  onLoad() {
    this.initData()
    this.startClock()
    this.getLocation()
  },

  onShow() {
    this.loadTodayRecord()
    this.loadRecentRecords()
    this.loadItems()
  },

  // 初始化数据
  initData() {
    this.loadStatistics()
    this.loadTodayRecord()
    this.loadRecentRecords()
    this.loadItems()
  },

  // 加载统计数据
  async loadStatistics() {
    try {
      const stats = await db.getStatistics()
      const totalPoints = db.getTotalPoints()
      this.setData({
        totalDays: stats.totalDays || 0,
        streakDays: stats.streakDays || 0,
        totalPoints: totalPoints
      })
    } catch (error) {
      console.error('加载统计数据失败', error)
    }
  },

  // 加载积分
  loadPoints() {
    const totalPoints = db.getTotalPoints()
    this.setData({ totalPoints })
  },

  // 加载打卡事项
  loadItems() {
    try {
      const items = db.getItems()
      const checkedCount = items.filter(item => item.checked).length
      const checkedItems = items.filter(item => item.checked)
      // 初始化每个事项的 moveX（滑动位置）
      const itemsWithMoveX = items.map(item => ({
        ...item,
        moveX: item.moveX || 0
      }))
      this.setData({
        items: itemsWithMoveX,
        checkedCount: checkedCount,
        checkedItems: checkedItems,
        totalCount: items.length
      })
    } catch (error) {
      console.error('加载事项失败', error)
    }
  },

  // 触摸开始
  onTouchStart(e) {
    const itemId = e.currentTarget.dataset.id
    const item = this.data.items.find(i => i.id === itemId)

    if (item) {
      this.setData({
        [`items[${this.data.items.findIndex(i => i.id === itemId)}].startX`]: e.touches[0].clientX
      })
    }
  },

  // 触摸移动
  onTouchMove(e) {
    const itemId = e.currentTarget.dataset.id
    const item = this.data.items.find(i => i.id === itemId)
    const itemIndex = this.data.items.findIndex(i => i.id === itemId)

    if (item) {
      const currentX = e.touches[0].clientX;
      const diffX = item.startX - currentX; // 计算向左滑动的距离

      if (diffX > 0) { // 左滑
        // 限制最大滑动距离为删除按钮的宽度
        const moveX = Math.min(diffX, 120); // 120rpx与WXSS中按钮宽度对应
        const items = [...this.data.items]
        items[itemIndex].moveX = -moveX
        this.setData({ items })
      } else { // 右滑
        // 右滑时，如果已经展开，可以跟随手指向右收起
        if (item.moveX < 0) {
          const moveX = Math.max(-120, diffX); // 限制范围
          const items = [...this.data.items]
          items[itemIndex].moveX = moveX
          this.setData({ items })
        }
      }
    }
  },

  // 触摸结束
  onTouchEnd(e) {
    const itemId = e.currentTarget.dataset.id
    const item = this.data.items.find(i => i.id === itemId)
    const itemIndex = this.data.items.findIndex(i => i.id === itemId)

    if (item) {
      const endX = e.changedTouches[0].clientX;
      const diffX = item.startX - endX;
      const buttonWidth = 120; // 删除按钮宽度

      const items = [...this.data.items]
      // 判断滑动是否超过阈值（如按钮宽度的40%）
      if (diffX > buttonWidth * 0.4) {
        // 超过阈值，自动滑出完整按钮
        items[itemIndex].moveX = -buttonWidth;
      } else {
        // 未超过阈值，自动收回复原
        items[itemIndex].moveX = 0;
      }

      this.setData({ items })
    }
  },

  // 切换事项勾选状态
  toggleItem(e) {
    const itemId = e.currentTarget.dataset.id
    const items = this.data.items
    const item = items.find(i => i.id === itemId)
    if (item) {
      item.checked = !item.checked
      // 如果勾选了，记录打卡时间
      if (item.checked) {
        const now = new Date()
        const hours = String(now.getHours()).padStart(2, '0')
        const minutes = String(now.getMinutes()).padStart(2, '0')
        item.checkTime = `${hours}:${minutes}`
      } else {
        item.checkTime = null
      }
      db.saveItems(items)

      const checkedCount = items.filter(i => i.checked).length
      const checkedItems = items.filter(i => i.checked)
      this.setData({
        items: items,
        checkedCount: checkedCount,
        checkedItems: checkedItems
      })

      // 更新今日打卡详情
      this.updateTodayStatus()
    }
  },

  // 编辑输入
  onItemEditInput(e) {
    const itemId = e.currentTarget.dataset.id
    const items = this.data.items.map(item => {
      if (item.id === itemId) {
        return { ...item, editName: e.detail.value }
      }
      return item
    })
    this.setData({ items })
  },

  // 失去焦点时保存
  onItemEditBlur(e) {
    // 空实现，因为我们使用弹窗编辑模式
  },

  // 确认编辑（回车键）
  onItemEditConfirm(e) {
    // 空实现，因为我们使用弹窗编辑模式
  },

  // 点击容器背景，重置所有滑动项
  onContainerTap() {
    const items = this.data.items.map(item => {
      if (item.moveX !== 0) {
        return { ...item, moveX: 0 }
      }
      return item
    })

    if (items.some(item => item.moveX !== 0)) {
      this.setData({ items })
    }
  },

  // 点击空白处重置滑动项
  onItemsSectionTap() {
    // 当点击列表区域但没点到具体项目时，重置所有滑动项
    const items = this.data.items.map(item => {
      if (item.moveX !== 0) {
        return { ...item, moveX: 0 }
      }
      return item
    })

    if (items.some(item => item.moveX !== 0)) {
      this.setData({ items })
    }
  },

  // 开始编辑事项（长按）
  startEditItem(e) {
    const itemId = e.currentTarget.dataset.id
    const item = this.data.items.find(i => i.id === itemId)

    if (item) {
      this.setData({
        showEditDialog: true,
        editingItemId: itemId,
        editingItemName: item.name,
        editingItemPoints: item.points || 5
      })
    }
  },

  // 点击事项（用于双击检测）
  onItemTap(e) {
    const itemId = e.currentTarget.dataset.id
    const now = Date.now()

    // 检查是否是双击（300ms内两次点击）
    if (this.data.lastTapId === itemId && now - this.data.lastTapTime < 300) {
      // 双击进入编辑
      this.startEditItem(e)
    }

    this.setData({
      lastTapId: itemId,
      lastTapTime: now
    })
  },




  // 删除事项（直接删除，模仿微信聊天记录）
  deleteItem(e) {
    const itemId = e.currentTarget.dataset.id
    db.deleteItem(itemId)
    this.loadItems()
    this.updateCheckedItems()
  },

  // 显示编辑事项弹窗
  showEditItemDialog() {
    this.setData({
      showEditDialog: true
    })
  },

  // 隐藏编辑事项弹窗
  hideEditItemDialog() {
    this.setData({
      showEditDialog: false,
      editingItemId: null,
      editingItemName: '',
      editingItemPoints: 5
    })
  },

  // 编辑事项名称输入
  onEditingItemInput(e) {
    this.setData({
      editingItemName: e.detail.value
    })
  },

  // 编辑事项积分输入
  onEditingPointsInput(e) {
    this.setData({
      editingItemPoints: e.detail.value
    })
  },

  // 确认编辑事项
  confirmEditItem() {
    const name = this.data.editingItemName.trim()
    const points = parseInt(this.data.editingItemPoints) || 5
    const itemId = this.data.editingItemId

    if (!name) {
      wx.showToast({
        title: '请输入事项名称',
        icon: 'none'
      })
      return
    }

    if (isNaN(points) || points <= 0) {
      wx.showToast({
        title: '请输入有效的积分数值',
        icon: 'none'
      })
      return
    }

    const items = this.data.items.map(item => {
      if (item.id === itemId) {
        return {
          ...item,
          name: name,
          points: points
        }
      }
      return item
    })

    db.saveItems(items)
    this.loadItems()
    this.hideEditItemDialog()

    wx.showToast({
      title: '编辑成功',
      icon: 'success'
    })
  },

  // 显示添加事项弹窗
  showAddItemDialog() {
    this.setData({
      showDialog: true,
      newItemName: ''
    })
  },

  // 隐藏添加事项弹窗
  hideAddItemDialog() {
    this.setData({
      showDialog: false,
      newItemName: '',
      newItemPoints: 5
    })
  },

  // 输入事项名称
  onNewItemInput(e) {
    this.setData({
      newItemName: e.detail.value
    })
  },

  // 输入积分
  onPointsInput(e) {
    this.setData({
      newItemPoints: e.detail.value
    })
  },

  // 确认添加事项
  confirmAddItem() {
    const name = this.data.newItemName.trim()
    const points = parseInt(this.data.newItemPoints) || 5

    if (!name) {
      wx.showToast({
        title: '请输入事项名称',
        icon: 'none'
      })
      return
    }

    db.addItem({ name, points })
    this.loadItems()
    this.hideAddItemDialog()

    wx.showToast({
      title: '添加成功',
      icon: 'success'
    })
  },

  // 更新已勾选事项列表
  updateCheckedItems() {
    const items = this.data.items
    const checkedItems = items.filter(item => item.checked)
    this.setData({ checkedItems })
  },

  // 加载今日打卡记录
  async loadTodayRecord() {
    try {
      const today = new Date()
      const dateStr = this.formatDate(today)
      const todayRecord = await db.getTodayRecord(dateStr)

      this.setData({
        todayRecord: todayRecord,
        canClockIn: !todayRecord
      })

      // 如果有今日记录，设置已勾选事项列表
      if (todayRecord && todayRecord.items) {
        const checkedItems = todayRecord.items.map(item => ({
          ...item,
          checked: true,
          checkTime: item.checkTime || todayRecord.time
        }))
        this.setData({ checkedItems })
      }
    } catch (error) {
      console.error('加载今日记录失败', error)
    }
  },

  // 更新今日打卡详情（根据当前勾选的事项）
  updateTodayStatus() {
    const checkedItems = this.data.items.filter(item => item.checked).map(item => ({
      ...item,
      checkTime: item.checkTime
    }))

    this.setData({
      checkedItems: checkedItems,
      // 如果没有今日打卡记录，显示当前勾选的事项
      todayRecord: this.data.todayRecord ? {
        ...this.data.todayRecord,
        items: checkedItems,
        completedCount: checkedItems.length,
        totalCount: this.data.totalCount,
        isComplete: checkedItems.length === this.data.totalCount && this.data.totalCount > 0
      } : null
    })
  },

  // 加载最近记录
  async loadRecentRecords() {
    try {
      const records = await db.getRecentRecords(10)
      this.setData({
        recentRecords: records
      })
    } catch (error) {
      console.error('加载记录失败', error)
    }
  },

  // 时钟更新
  startClock() {
    this.updateTime()
    setInterval(() => {
      this.updateTime()
    }, 1000)
  },

  // 更新时间
  updateTime() {
    const now = new Date()
    const hours = String(now.getHours()).padStart(2, '0')
    const minutes = String(now.getMinutes()).padStart(2, '0')
    const seconds = String(now.getSeconds()).padStart(2, '0')
    this.setData({
      currentTime: `${hours}:${minutes}:${seconds}`
    })
  },

  // 获取位置
  getLocation() {
    wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        const { latitude, longitude } = res
        this.setData({
          location: `位置: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`
        })
      },
      fail: (err) => {
        console.log('获取位置失败', err)
      }
    })
  },

  // 打卡处理
  async handleClockIn() {
    if (!this.data.canClockIn) {
      wx.showToast({
        title: '今日已打卡',
        icon: 'none'
      })
      return
    }

    if (this.data.checkedCount === 0) {
      wx.showToast({
        title: '请至少勾选一个事项',
        icon: 'none'
      })
      return
    }

    try {
      // 获取位置
      const location = await this.getDetailLocation()

      // 创建打卡记录
      const record = {
        id: Date.now(),
        date: this.formatDate(new Date()),
        time: this.formatTime(new Date()),
        location: location,
        note: '',
        status: 'success',
        createdAt: new Date().toISOString()
      }

      // 保存到数据库
      await db.addRecord(record)

      // 刷新界面
      this.loadTodayRecord()
      this.loadRecentRecords()
      this.loadStatistics()
      this.loadItems()
      this.loadPoints()

      // 显示成功提示
      const isComplete = this.data.checkedCount === this.data.totalCount
      wx.showToast({
        title: isComplete ? '打卡完成！' : '已打卡（部分完成）',
        icon: isComplete ? 'success' : 'none'
      })
    } catch (error) {
      console.error('打卡失败', error)
      wx.showToast({
        title: '打卡失败，请重试',
        icon: 'none'
      })
    }
  },

  // 获取详细位置
  getDetailLocation() {
    return new Promise((resolve) => {
      wx.getLocation({
        type: 'gcj02',
        success: (res) => {
          const { latitude, longitude } = res
          resolve(`位置: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`)
        },
        fail: () => {
          resolve('未知位置')
        }
      })
    })
  },

  // 跳转到统计页面
  goStatistics() {
    wx.navigateTo({
      url: '/pages/statistics/statistics'
    })
  },

  // 跳转到排行榜
  goRanking() {
    wx.navigateTo({
      url: '/pages/ranking/ranking'
    })
  },

  // 格式化日期
  formatDate(date) {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  },

  // 格式化时间
  formatTime(date) {
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    return `${hours}:${minutes}`
  },

  onShareAppMessage() {
    return {
      title: '一起来打卡吧！',
      path: '/pages/index/index'
    }
  }
})
