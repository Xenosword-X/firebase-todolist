// 載入環境變數（必須在所有 import 之前執行）
import 'dotenv/config'

import express from 'express'
// cors middleware：解決跨來源資源共享問題
// Vue dev server（port 5173）呼叫 Express（port 3000）時，瀏覽器會先發 preflight 請求
// 沒有 cors 設定的話，瀏覽器會擋下這些請求
import cors from 'cors'
import { fileURLToPath } from 'url'
import todosRouter from './routes/todos.js'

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

// ESM 沒有 require.main，改用 import.meta.url 與 process.argv[1] 比較
// 只有直接執行此檔案時才啟動監聽，被 import 引入時不佔用 port
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  app.listen(PORT, () => {
    console.log(`伺服器已啟動，監聽 port ${PORT}`)
  })
}

// 匯出 app 供測試使用
export default app
