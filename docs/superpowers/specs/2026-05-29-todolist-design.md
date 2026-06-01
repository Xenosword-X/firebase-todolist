# Todo List 應用設計規格

**日期：** 2026-05-29  
**技術棧：** Vue 3 + Express + Firebase Realtime Database  
**目的：** 學習 RESTful API 設計，練習 Express 與 Firebase Admin SDK 整合

---

## 一、專案背景與目標

- 個人學習專案，不需要登入驗證
- 專注練習 Express RESTful API 設計與 Firebase Admin SDK 用法
- 前端以 Vue 3 Composition API 實作，不引入 Pinia/Vuex
- 所有重要程式碼段落必須附上中文註解，幫助學習者理解每一步的意圖
- Firebase 現有 `familyMembers` 節點不異動，新增獨立 `todos` 節點

---

## 二、架構

```
┌─────────────┐   HTTP 請求    ┌──────────────────┐   Admin SDK   ┌─────────────────┐
│  Vue 前端   │ ─────────────▶ │  Express 後端    │ ────────────▶ │ Firebase RTDB   │
│  port 5173  │ ◀───────────── │  port 3000       │ ◀──────────── │ /todos 節點     │
└─────────────┘   JSON 回應    └──────────────────┘               └─────────────────┘
```

---

## 三、資料夾結構

```
firebase_todolist/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── firebase.js       # Firebase Admin SDK 初始化
│   │   ├── routes/
│   │   │   └── todos.js          # /api/todos 路由處理
│   │   └── app.js                # Express 入口，掛載 middleware 與路由
│   ├── serviceAccountKey.json    # Firebase 服務帳號金鑰（不進 git）
│   ├── .env                      # 環境變數（不進 git）
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── todos.js          # 封裝所有 axios API 呼叫
│   │   ├── components/
│   │   │   ├── TodoItem.vue      # 單筆 todo 顯示與操作
│   │   │   └── TodoForm.vue      # 新增 todo 表單
│   │   ├── App.vue               # 主頁面，持有狀態
│   │   └── main.js
│   └── package.json
└── .gitignore
```

---

## 四、Firebase 資料模型

節點路徑：`/todos/{id}`

```json
{
  "todos": {
    "-abc123": {
      "title": "買牛奶",
      "completed": false,
      "dueDate": "2026-05-31",
      "createdAt": 1780025177000
    }
  }
}
```

| 欄位 | 型別 | 說明 |
|------|------|------|
| `title` | string | 待辦事項標題，必填 |
| `completed` | boolean | 是否完成，預設 false |
| `dueDate` | string \| null | 截止日期 ISO 格式（YYYY-MM-DD），可為 null |
| `createdAt` | number | Unix timestamp（毫秒），由後端寫入 |

---

## 五、RESTful API 端點

Base URL：`http://localhost:3000/api`

| 方法 | 路徑 | 說明 | 成功狀態碼 |
|------|------|------|-----------|
| GET | `/todos` | 取得所有 todos（陣列，依 createdAt 排序） | 200 |
| POST | `/todos` | 新增一筆 todo | 201 |
| PATCH | `/todos/:id` | 更新指定 todo 的部分欄位 | 200 |
| DELETE | `/todos/:id` | 刪除指定 todo | 200 |

### 請求 / 回應範例

**POST `/api/todos`**
```json
// 請求 body
{ "title": "買牛奶", "dueDate": "2026-05-31" }

// 回應 201
{ "id": "-abc123", "title": "買牛奶", "completed": false, "dueDate": "2026-05-31", "createdAt": 1780025177000 }
```

**PATCH `/api/todos/:id`**（只傳要修改的欄位）
```json
// 請求 body
{ "completed": true }

// 回應 200
{ "id": "-abc123", "title": "買牛奶", "completed": true, "dueDate": "2026-05-31", "createdAt": 1780025177000 }
```

**DELETE `/api/todos/:id`**
```json
// 回應 200
{ "message": "Todo deleted" }
```

### 錯誤回應格式
```json
{ "error": "Title is required" }       // 400 Bad Request
{ "error": "Todo not found" }          // 404 Not Found
{ "error": "Internal server error" }   // 500
```

---

## 六、Vue 前端設計

### 介面風格
極簡白底，無多餘裝飾，專注功能。

### 元件職責

| 元件 | 職責 |
|------|------|
| `App.vue` | 持有 todos 陣列狀態；頁面載入時呼叫 GET API；傳 props 給子元件；接收子元件 emit 並呼叫對應 API |
| `TodoForm.vue` | 文字輸入 + 日期選擇；送出時 emit `add` 事件（帶 title、dueDate）給 App |
| `TodoItem.vue` | 顯示單筆 todo；勾選 checkbox emit `toggle`；點刪除 emit `delete`；點編輯進入行內編輯模式 emit `edit` |
| `src/api/todos.js` | 封裝所有 axios 呼叫，統一設定 baseURL，所有元件透過此模組存取後端 |

### 狀態管理策略
不使用 Pinia/Vuex。所有 todos 狀態存於 `App.vue` 的 `ref([])`，透過 props 向下傳遞，透過 emit 向上更新。API 呼叫成功後直接更新本地陣列（不重新 fetch），保持 UI 即時回應。

### 過濾功能
`App.vue` 內以 `computed` 實作三種視圖：全部 / 未完成 / 已完成，不需額外路由。

---

## 七、CORS 設定

Vue 前端（port 5173）與 Express 後端（port 3000）是不同來源，瀏覽器預設會封鎖跨來源請求。  
後端需安裝並掛載 `cors` middleware：

```js
// app.js
const cors = require('cors')
app.use(cors({ origin: 'http://localhost:5173' }))
```

---

## 八、錯誤處理策略

- 後端：所有路由用 `try/catch` 包裹，統一回傳 `{ error: string }` 格式
- 前端：API 呼叫失敗時以 `alert()` 顯示錯誤訊息（學習用途，不需複雜 Toast 元件）

---

## 九、不在範圍內

- 使用者登入驗證（Firebase Auth）
- 即時監聽（onValue）—— 使用一次性 HTTP 請求即可
- 優先級 / 標籤分類
- 分頁或搜尋
