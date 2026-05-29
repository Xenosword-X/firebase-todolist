const express = require('express')
const router = express.Router()
// 引入 Firebase Realtime Database 實例
const db = require('../config/firebase')

// GET /api/todos — 取得所有 todos，依建立時間升冪排序
router.get('/', async (req, res) => {
  try {
    // once('value')：讀取一次資料，回傳 DataSnapshot 物件
    // 與 on('value') 的差別：once 只讀一次，不持續監聽
    const snapshot = await db.ref('/todos').once('value')
    const data = snapshot.val()

    // Firebase RTDB 節點不存在時 val() 回傳 null，統一轉成空陣列回傳
    if (!data) {
      return res.json([])
    }

    // Firebase 儲存的是物件（{'-id1': {...}, '-id2': {...}}），需轉成陣列
    // Object.entries 把物件拆成 [key, value] 對，再展開 value 並加入 id 欄位
    const todos = Object.entries(data).map(([id, value]) => ({ id, ...value }))

    // 依 createdAt 升冪排序（數字越小代表越早建立）
    todos.sort((a, b) => a.createdAt - b.createdAt)

    res.json(todos)
  } catch (error) {
    console.error('GET /todos 錯誤：', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// POST /api/todos — 新增一筆 todo
router.post('/', async (req, res) => {
  try {
    const { title, dueDate } = req.body

    // 驗證必填欄位：title 不得為空
    if (!title || title.trim() === '') {
      return res.status(400).json({ error: 'Title is required' })
    }

    // 準備要儲存到 Firebase 的資料
    const newTodo = {
      title: title.trim(),
      completed: false,          // 新 todo 預設未完成
      dueDate: dueDate || null,  // 未填截止日就存 null
      createdAt: Date.now(),     // 記錄建立時間（毫秒 Unix timestamp），由後端寫入
    }

    // push() 在 /todos 節點下自動產生一個唯一子節點（key 如 -Nxyz123）
    // 這是 Firebase RTDB 新增資料的標準做法
    const newRef = db.ref('/todos').push()
    await newRef.set(newTodo)

    // 回傳 201 Created，附上完整的新 todo（含 id）
    res.status(201).json({ id: newRef.key, ...newTodo })
  } catch (error) {
    console.error('POST /todos 錯誤：', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// PATCH /api/todos/:id — 更新指定 todo 的部分欄位
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params

    // 先查該 todo 是否存在（避免對不存在的節點操作）
    const snapshot = await db.ref(`/todos/${id}`).once('value')
    if (!snapshot.exists()) {
      return res.status(404).json({ error: 'Todo not found' })
    }

    // 只允許更新這三個欄位，防止客戶端覆蓋 id 或 createdAt
    const { title, completed, dueDate } = req.body
    const updates = {}
    if (title !== undefined) updates.title = title.trim()
    if (completed !== undefined) updates.completed = completed
    if (dueDate !== undefined) updates.dueDate = dueDate

    // update() 只更新傳入的欄位，其他欄位維持原狀（與 set() 覆蓋全部不同）
    await db.ref(`/todos/${id}`).update(updates)

    // 合併原始資料與更新欄位後回傳
    res.json({ id, ...snapshot.val(), ...updates })
  } catch (error) {
    console.error('PATCH /todos/:id 錯誤：', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// DELETE /api/todos/:id — 刪除指定 todo
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params

    // 先確認 todo 存在，避免刪除不存在的資料
    const snapshot = await db.ref(`/todos/${id}`).once('value')
    if (!snapshot.exists()) {
      return res.status(404).json({ error: 'Todo not found' })
    }

    // remove() 刪除該節點及其所有子節點
    await db.ref(`/todos/${id}`).remove()

    res.json({ message: 'Todo deleted' })
  } catch (error) {
    console.error('DELETE /todos/:id 錯誤：', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

module.exports = router
