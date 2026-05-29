<script setup>
// ref：建立響應式變數；computed：依賴其他響應式變數自動計算；onMounted：元件掛載後執行
import { ref, computed, onMounted } from 'vue'
import TodoForm from './components/TodoForm.vue'
import TodoItem from './components/TodoItem.vue'
import { getTodos, createTodo, updateTodo, deleteTodo } from './api/todos'

// todos 是整個應用的核心狀態，所有子元件顯示的資料都來自這裡
const todos = ref([])

// 過濾條件：'all'（全部）| 'active'（未完成）| 'completed'（已完成）
const filter = ref('all')

// computed：當 todos 或 filter 改變時自動重新計算，效能比直接 watch 好
const filteredTodos = computed(() => {
  if (filter.value === 'active')    return todos.value.filter(t => !t.completed)
  if (filter.value === 'completed') return todos.value.filter(t => t.completed)
  return todos.value  // 'all'：回傳全部
})

// 統計數字，用來顯示「N 件待辦」
const activeCount = computed(() => todos.value.filter(t => !t.completed).length)
const totalCount  = computed(() => todos.value.length)

// onMounted：元件第一次顯示到畫面後，從後端抓取所有 todos
onMounted(async () => {
  try {
    const res = await getTodos()
    todos.value = res.data
  } catch (err) {
    alert('無法載入待辦事項，請確認後端伺服器是否已啟動（port 3000）')
  }
})

// 新增 todo（由 TodoForm 的 @add 事件觸發）
const handleAdd = async ({ title, dueDate }) => {
  try {
    const res = await createTodo({ title, dueDate })
    // API 成功後直接把新 todo 推進陣列，不重新 fetch（更快、不閃動）
    todos.value.push(res.data)
  } catch (err) {
    alert('新增失敗，請再試一次')
  }
}

// 切換完成狀態（由 TodoItem 的 @toggle 事件觸發，帶 id）
const handleToggle = async (id) => {
  // 先在本地找到這筆 todo
  const todo = todos.value.find(t => t.id === id)
  if (!todo) return
  try {
    // 把目前狀態反轉後送給後端
    await updateTodo(id, { completed: !todo.completed })
    // 後端成功後再更新本地，確保本地和資料庫同步
    todo.completed = !todo.completed
  } catch (err) {
    alert('更新失敗，請再試一次')
  }
}

// 刪除 todo（由 TodoItem 的 @delete 事件觸發）
const handleDelete = async (id) => {
  try {
    await deleteTodo(id)
    // filter 回傳不包含已刪除 id 的新陣列，取代原陣列
    todos.value = todos.value.filter(t => t.id !== id)
  } catch (err) {
    alert('刪除失敗，請再試一次')
  }
}

// 編輯 todo（由 TodoItem 的 @edit 事件觸發，帶 id 和更新的欄位）
const handleEdit = async (id, updates) => {
  try {
    const res = await updateTodo(id, updates)
    // 找到對應 index 後用後端回傳的完整資料更新陣列
    const index = todos.value.findIndex(t => t.id === id)
    if (index !== -1) todos.value[index] = res.data
  } catch (err) {
    alert('儲存失敗，請再試一次')
  }
}
</script>

<template>
  <div class="container">
    <h1 class="title">My Todo List</h1>
    <p class="subtitle">{{ activeCount }} 件待辦，共 {{ totalCount }} 件</p>

    <!-- TodoForm 元件：使用者輸入後發出 add 事件，由 handleAdd 處理 -->
    <TodoForm @add="handleAdd" />

    <!-- 過濾按鈕群 -->
    <div class="filter-group">
      <!--
        v-for 迴圈渲染三個按鈕
        :class 動態綁定 active class，讓目前選中的按鈕有不同樣式
      -->
      <button
        v-for="f in ['all', 'active', 'completed']"
        :key="f"
        class="filter-btn"
        :class="{ active: filter === f }"
        @click="filter = f"
      >
        {{ { all: '全部', active: '未完成', completed: '已完成' }[f] }}
      </button>
    </div>

    <!-- Todo 清單 -->
    <div class="todo-list">
      <!--
        v-for 遍歷 filteredTodos（已依過濾條件篩選）
        :key="todo.id" 讓 Vue 能精確追蹤每一筆的更新，避免不必要的 DOM 重建
        各事件處理器對應 TodoItem emit 出的事件名稱
      -->
      <TodoItem
        v-for="todo in filteredTodos"
        :key="todo.id"
        :todo="todo"
        @toggle="handleToggle"
        @delete="handleDelete"
        @edit="handleEdit"
      />

      <!-- 沒有符合條件的項目時顯示提示文字 -->
      <p v-if="filteredTodos.length === 0" class="empty-hint">
        {{ filter === 'all' ? '還沒有待辦事項，新增一個吧！' : '沒有符合條件的項目' }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.container {
  max-width: 540px;
  margin: 40px auto;
  padding: 0 16px;
}

.title {
  font-size: 22px;
  font-weight: 700;
  margin-bottom: 4px;
}

.subtitle {
  font-size: 12px;
  color: #adb5bd;
  margin-bottom: 20px;
}

.filter-group {
  display: flex;
  gap: 6px;
  margin-bottom: 16px;
}

.filter-btn {
  background: #f8f9fa;
  color: #6c757d;
  border: 1px solid #dee2e6;
  border-radius: 20px;
  padding: 4px 12px;
  font-size: 12px;
  transition: all 0.15s;
}

/* 目前選中的過濾條件按鈕 */
.filter-btn.active {
  background: #212529;
  color: #fff;
  border-color: #212529;
}

.todo-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.empty-hint {
  text-align: center;
  color: #adb5bd;
  font-size: 14px;
  padding: 24px 0;
}
</style>
