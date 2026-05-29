// 引入 axios HTTP 客戶端
import axios from 'axios'

// 建立 axios 實例，統一設定後端 API 的 baseURL
// 之後只需呼叫 api.get('/')，axios 會自動補上 http://localhost:3000/api/todos
const api = axios.create({
  baseURL: 'http://localhost:3000/api/todos',
})

// 取得所有 todos
// 回傳 Promise，resolve 後 res.data 是 todo 陣列
export const getTodos = () => api.get('/')

// 新增一筆 todo
// data 格式：{ title: string, dueDate: string | null }
export const createTodo = (data) => api.post('/', data)

// 更新指定 todo（只傳要修改的欄位）
// id：Firebase 自動生成的 key（如 -Nxyz123）
// data 格式：{ title?, completed?, dueDate? }
export const updateTodo = (id, data) => api.patch(`/${id}`, data)

// 刪除指定 todo
export const deleteTodo = (id) => api.delete(`/${id}`)
