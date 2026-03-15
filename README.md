# 微信小程序打卡应用

一个功能完整的微信小程序打卡应用，支持个人打卡、搭档打卡、统计报表和排行榜功能。

## 项目结构

```
clockin-app/
├── app.js              # 小程序入口文件
├── app.json            # 小程序配置文件
├── app.wxss            # 全局样式文件
├── sitemap.json        # 搜索配置
├── pages/              # 页面目录
│   ├── index/          # 我的打卡页面
│   │   ├── index.wxml
│   │   ├── index.wxss
│   │   ├── index.js
│   │   └── index.json
│   ├── partner/        # 搭档打卡页面
│   │   ├── partner.wxml
│   │   ├── partner.wxss
│   │   ├── partner.js
│   │   └── partner.json
│   ├── statistics/     # 统计报表页面
│   │   ├── statistics.wxml
│   │   ├── statistics.wxss
│   │   ├── statistics.js
│   │   └── statistics.json
│   └── ranking/        # 排行榜页面
│       ├── ranking.wxml
│       ├── ranking.wxss
│       ├── ranking.js
│       └── ranking.json
└── utils/              # 工具类
    └── db.js           # 数据库工具类
```

## 功能特性

### 1. 我的打卡 (首页)
- 显示累计打卡天数和连续打卡天数
- 大号打卡按钮，支持今日打卡
- 实时显示当前时间
- 获取打卡位置信息
- 显示今日打卡详情
- 展示最近打卡记录

### 2. 搭档打卡
- 绑定打卡搭档（通过ID）
- 查看搭档打卡统计
- 打卡天数对比（进度条展示）
- 查看搭档打卡记录
- 随机激励语

### 3. 统计报表
- 累计打卡、连续打卡、最长连续打卡统计
- 打卡日历视图（月份切换）
- 本月打卡统计（打卡天数、遗漏天数、打卡率）
- 全部打卡记录列表

### 4. 排行榜
- 前三名特殊展示（带皇冠和奖牌效果）
- 完整排行榜列表
- 我的排名高亮显示
- 实时排名数据

## 快速开始

### 1. 使用微信开发者工具

1. 打开 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. 选择"小程序项目"
3. 项目目录选择 `clockin-app` 文件夹
4. AppID 填写你的小程序AppID（测试可使用测试号）
5. 点击"新建"

### 2. 配置项目

1. 在 `app.json` 中修改 `navigationBarTitleText` 为你的应用名称
2. 修改 `app.js` 中的云服务器地址（如使用云数据库）

### 3. 数据存储说明

当前版本使用微信小程序的本地存储（`wx.setStorageSync`）保存数据，适合个人使用和测试。

如需使用云数据库，需要：

1. 在微信小程序后台开通云开发
2. 创建数据库集合（records、users）
3. 修改 `utils/db.js` 中的云数据库调用逻辑

### 4. 添加统计页面入口

在 `pages/index/index.wxml` 中添加统计页面入口按钮：

```html
<button class="nav-btn" bindtap="goStatistics">查看统计</button>
```

在 `pages/index/index.js` 中添加：

```javascript
goStatistics() {
  wx.navigateTo({
    url: '/pages/statistics/statistics'
  })
}
```

### 5. 添加排行榜入口

在任意页面添加排行榜入口按钮：

```html
<button class="nav-btn" bindtap="goRanking">排行榜</button>
```

在对应 js 文件中添加：

```javascript
goRanking() {
  wx.navigateTo({
    url: '/pages/ranking/ranking'
  })
}
```

## 数据库说明

### 当前实现（本地存储）

- `records`: 打卡记录数组
- `users`: 用户信息数组

### 云数据库版本

如需升级到云数据库，需要创建以下集合：

#### records 集合
```json
{
  "_id": "自动生成",
  "userId": "用户ID",
  "date": "2026-01-19",
  "time": "09:30",
  "location": "位置信息",
  "note": "备注",
  "status": "success",
  "createdAt": "2026-01-19T09:30:00Z"
}
```

#### users 集合
```json
{
  "_id": "自动生成",
  "id": "用户唯一ID",
  "name": "用户名称",
  "totalDays": 0,
  "streakDays": 0,
  "maxStreakDays": 0,
  "createdAt": "2026-01-19T09:30:00Z"
}
```

## 接口说明

### 数据库工具类 (utils/db.js)

```javascript
// 添加打卡记录
await db.addRecord(record)

// 获取今日记录
await db.getTodayRecord(date)

// 获取最近记录
await db.getRecentRecords(limit)

// 获取全部记录
await db.getAllRecords()

// 获取月度记录
await db.getMonthRecords(year, month)

// 获取统计数据
await db.getStatistics()

// 获取排行榜
await db.getRanking()
```

## 部署说明

1. 在微信开发者工具中，点击"上传"按钮
2. 登录微信小程序后台，进入"版本管理"
3. 在"开发版本"中找到你上传的版本
4. 点击"选为体验版本"生成体验码
5. 通过体验码分享给其他用户体验

## 注意事项

1. **AppID**: 部署前需要申请正式的小程序AppID
2. **域名白名单**: 如使用云服务，需在后台配置服务器域名白名单
3. **权限申请**: 使用地理位置功能需要申请权限
4. **订阅消息**: 提醒通知功能需要申请订阅消息模板

## 扩展功能建议

1. **云数据库**: 将本地存储升级为云数据库，支持多用户真实数据
2. **微信登录**: 集成微信登录功能，获取用户真实信息
3. **分享功能**: 完善分享到朋友圈、好友功能
4. **签到奖励**: 添加打卡奖励机制
5. **主题切换**: 支持深色模式
6. **数据导出**: 支持导出打卡数据为Excel
"# clockin" 
