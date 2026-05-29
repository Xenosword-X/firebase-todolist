// supertest 讓我們無需啟動真實 port 就能測試 Express 路由
const request = require('supertest')

// jest.mock 替換掉真實的 Firebase 模組，測試時不會真的連接 Firebase
// 工廠函式回傳一個仿造的 db 物件，模擬 Firebase Admin SDK 的 API 形狀
jest.mock('../src/config/firebase', () => {
  // 模擬 push() 後拿到的 ref（帶有自動生成的 key 和 set 方法）
  const mockPushRef = {
    key: 'new-todo-id',            // Firebase 自動產生的唯一 ID
    set: jest.fn().mockResolvedValue(), // set() 儲存資料，模擬成功（回傳 resolved Promise）
  }
  // 模擬 db.ref('/todos') 或 db.ref('/todos/-id1') 等回傳的 ref 物件
  const mockRef = {
    once: jest.fn(),                               // 讀取資料
    push: jest.fn().mockReturnValue(mockPushRef),  // 建立新節點
    update: jest.fn().mockResolvedValue(),         // 更新資料
    remove: jest.fn().mockResolvedValue(),         // 刪除資料
  }
  // db.ref() 不論傳入什麼路徑，都回傳同一個 mockRef（簡化測試）
  return { ref: jest.fn().mockReturnValue(mockRef) }
})

const app = require('../src/app')
const db = require('../src/config/firebase')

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
    expect(res.body.id).toBe('new-todo-id')   // 來自 mockPushRef.key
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
    expect(res.body.completed).toBe(true)   // 已更新
    expect(res.body.title).toBe('買牛奶')   // 原有欄位保留
  })

  test('todo 不存在時回傳 404', async () => {
    // 模擬 Firebase 查無此 id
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
    // 模擬 todo 存在
    db.ref().once.mockResolvedValue({ exists: () => true })

    const res = await request(app).delete('/api/todos/-id1')

    expect(res.status).toBe(200)
    expect(res.body.message).toBe('Todo deleted')
    // 確認 remove() 有被呼叫
    expect(db.ref().remove).toHaveBeenCalled()
  })

  test('todo 不存在時回傳 404', async () => {
    db.ref().once.mockResolvedValue({ exists: () => false })

    const res = await request(app).delete('/api/todos/not-exist')

    expect(res.status).toBe(404)
    expect(res.body.error).toBe('Todo not found')
  })
})
