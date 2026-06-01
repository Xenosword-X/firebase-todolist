// supertest 讓我們無需啟動真實 port 就能測試 Express 路由
import request from 'supertest'
// ESM 模式下 jest 不是全域物件，需明確 import
import { jest } from '@jest/globals'

// ── ESM Mock 設定 ───────────────────────────────────────────────────────────
// ESM 不能用 jest.mock()，改用 jest.unstable_mockModule()
// 必須在任何 import 該模組（或依賴它的模組）之前呼叫

// 先宣告 mock 物件，factory 是 lazy 呼叫的，所以這裡定義沒問題
const mockPushRef = {
  key: 'new-todo-id',
  set: jest.fn().mockResolvedValue(),
}
const mockRef = {
  once: jest.fn(),
  push: jest.fn().mockReturnValue(mockPushRef),
  update: jest.fn().mockResolvedValue(),
  remove: jest.fn().mockResolvedValue(),
}

// 注意：ESM mock 的 factory 必須回傳含 default 屬性的物件（模擬 export default）
jest.unstable_mockModule('../src/config/firebase.js', () => ({
  default: { ref: jest.fn().mockReturnValue(mockRef) },
}))

// 必須在 mock 設定完成後才動態 import，確保 app 拿到的是 mock 版本的 firebase
// ESM 支援頂層 await（Top-level await），不需包在 async function 裡
const { default: app } = await import('../src/app.js')
const { default: db } = await import('../src/config/firebase.js')

// ==================== GET /api/todos ====================
describe('GET /api/todos', () => {
  beforeEach(() => {
    // 每次測試前清除呼叫紀錄，避免測試之間互相污染
    jest.clearAllMocks()
  })

  test('資料庫無資料時回傳空陣列', async () => {
    // 模擬 Firebase snapshot.val() 回傳 null（節點不存在）
    db.ref().once.mockResolvedValue({ val: () => null, exists: () => false })

    const res = await request(app).get('/api/todos')

    expect(res.status).toBe(200)
    expect(res.body).toEqual([])
  })

  test('有資料時回傳依 createdAt 排序的陣列', async () => {
    // 模擬 Firebase 回傳物件格式（key 是自動生成的 ID）
    const mockData = {
      '-id1': { title: '買牛奶', completed: false, dueDate: '2026-05-31', createdAt: 1000 },
      '-id2': { title: '讀書',   completed: true,  dueDate: null,         createdAt: 500  },
    }
    db.ref().once.mockResolvedValue({ val: () => mockData, exists: () => true })

    const res = await request(app).get('/api/todos')

    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(2)
    // createdAt 500 的 -id2 應排在前面
    expect(res.body[0].id).toBe('-id2')
    expect(res.body[1].id).toBe('-id1')
  })
})

// ==================== POST /api/todos ====================
describe('POST /api/todos', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('成功新增 todo，回傳 201 與新建資料', async () => {
    const res = await request(app)
      .post('/api/todos')
      .send({ title: '買牛奶', dueDate: '2026-05-31' })

    expect(res.status).toBe(201)
    expect(res.body.id).toBe('new-todo-id')
    expect(res.body.title).toBe('買牛奶')
    expect(res.body.completed).toBe(false)
    expect(res.body.dueDate).toBe('2026-05-31')
    expect(typeof res.body.createdAt).toBe('number')
  })

  test('title 為空字串時回傳 400', async () => {
    const res = await request(app)
      .post('/api/todos')
      .send({ title: '' })

    expect(res.status).toBe(400)
    expect(res.body.error).toBe('Title is required')
  })

  test('未傳 title 時回傳 400', async () => {
    const res = await request(app)
      .post('/api/todos')
      .send({})

    expect(res.status).toBe(400)
    expect(res.body.error).toBe('Title is required')
  })
})

// ==================== PATCH /api/todos/:id ====================
describe('PATCH /api/todos/:id', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('成功更新欄位，回傳更新後的完整資料', async () => {
    const existingTodo = {
      title: '買牛奶', completed: false, dueDate: '2026-05-31', createdAt: 1000,
    }
    // 模擬 Firebase 查到該 todo 存在
    db.ref().once.mockResolvedValue({ exists: () => true, val: () => existingTodo })

    const res = await request(app)
      .patch('/api/todos/-id1')
      .send({ completed: true })

    expect(res.status).toBe(200)
    expect(res.body.id).toBe('-id1')
    expect(res.body.completed).toBe(true)
    expect(res.body.title).toBe('買牛奶')
  })

  test('todo 不存在時回傳 404', async () => {
    db.ref().once.mockResolvedValue({ exists: () => false, val: () => null })

    const res = await request(app)
      .patch('/api/todos/not-exist')
      .send({ completed: true })

    expect(res.status).toBe(404)
    expect(res.body.error).toBe('Todo not found')
  })
})

// ==================== DELETE /api/todos/:id ====================
describe('DELETE /api/todos/:id', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('成功刪除 todo，回傳成功訊息', async () => {
    db.ref().once.mockResolvedValue({ exists: () => true })

    const res = await request(app).delete('/api/todos/-id1')

    expect(res.status).toBe(200)
    expect(res.body.message).toBe('Todo deleted')
    expect(db.ref().remove).toHaveBeenCalled()
  })

  test('todo 不存在時回傳 404', async () => {
    db.ref().once.mockResolvedValue({ exists: () => false })

    const res = await request(app).delete('/api/todos/not-exist')

    expect(res.status).toBe(404)
    expect(res.body.error).toBe('Todo not found')
  })
})
