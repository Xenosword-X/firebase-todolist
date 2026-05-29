// 載入環境變數（必須在所有 require 之前執行）
require('dotenv').config()

const express = require('express')
// cors middleware：解決跨來源資源共享問題
// Vue dev server（port 5173）呼叫 Express（port 3000）時，瀏覽器會先發 preflight 請求
// 沒有 cors 設定的話，瀏覽器會擋下這些請求
const cors = require('cors')
const todosRouter = require('./routes/todos')

const app = express()
const PORT = process.env.PORT || 3000

// 只允許來自 Vue 開發伺服器的跨來源請求
app.use(cors({ origin: 'http://localhost:5173' }))

// 讓 Express 自動解析請求 body 中的 JSON（否則 req.body 會是 undefined）
app.use(express.json())

// 將 /api/todos 開頭的所有請求交給 todosRouter 處理
app.use('/api/todos', todosRouter)

// 健康檢查端點，可用來確認伺服器是否正常運作
app.get('/health', (req, res) => {
  res.json({ status: 'ok' })
})

// 只有在直接執行此檔案時才啟動監聽（而非被 require 引入時）
// 這樣測試用 require('../src/app') 時不會真的佔用 port
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`伺服器已啟動，監聽 port ${PORT}`)
  })
}

// 匯出 app 供測試使用
module.exports = app
