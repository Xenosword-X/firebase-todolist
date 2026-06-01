// 載入 .env 中的環境變數，讓 process.env.FIREBASE_DATABASE_URL 可用
import 'dotenv/config'

// Firebase Admin SDK：後端使用的官方 SDK，比前端 Web SDK 有更高的存取權限
import admin from 'firebase-admin'

// ESM 原生不支援直接 import JSON，用 createRequire 建立一個 require 函式來載入
import { createRequire } from 'module'
const require = createRequire(import.meta.url)

// 服務帳號金鑰：用來向 Firebase 證明這個後端有操作資料庫的權限
// 此檔案已加入 .gitignore，不會上傳至版控
const serviceAccount = require('../../serviceAccountKey.json')

// 快速失敗：如果環境變數未設定，立即丟出明確的錯誤訊息
if (!process.env.FIREBASE_DATABASE_URL) {
  throw new Error('Missing required env var: FIREBASE_DATABASE_URL')
}

// 防止重複初始化（例如測試中 jest.resetModules() 後重新 import）
// admin.apps 是已初始化的 app 陣列，長度為 0 代表尚未初始化
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    databaseURL: process.env.FIREBASE_DATABASE_URL,
  })
}

// 取得 Realtime Database 實例，匯出供其他模組使用
const db = admin.database()

export default db
