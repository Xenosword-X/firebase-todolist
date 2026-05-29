<script setup>
import { ref } from 'vue'

// defineProps 宣告從父元件接收的資料
// todo 物件格式：{ id, title, completed, dueDate, createdAt }
const props = defineProps({
  todo: {
    type: Object,
    required: true,
  },
})

// 宣告此元件會發出的事件，父元件監聽後負責呼叫 API
const emit = defineEmits(['toggle', 'delete', 'edit'])

// 行內編輯模式的狀態
const isEditing = ref(false)
const editTitle = ref('')
const editDueDate = ref('')

// 進入編輯模式：把目前的值填入編輯欄位
const startEdit = () => {
  editTitle.value = props.todo.title
  editDueDate.value = props.todo.dueDate || ''
  isEditing.value = true
}

// 確認編輯：把更新的資料發給父元件
const confirmEdit = () => {
  if (!editTitle.value.trim()) return
  emit('edit', props.todo.id, {
    title: editTitle.value.trim(),
    dueDate: editDueDate.value || null,
  })
  isEditing.value = false
}

// 取消編輯，恢復顯示模式
const cancelEdit = () => {
  isEditing.value = false
}

// 格式化截止日期，只顯示月/日（例如 "2026-05-31" → "05/31"）
const formatDate = (dateStr) => {
  if (!dateStr) return ''
  const [, month, day] = dateStr.split('-')
  return `${month}/${day}`
}
</script>

<template>
  <!--
    :class 動態綁定：當 todo.completed 為 true 時，加上 completed class
    這樣已完成的 todo 會套用半透明與刪除線樣式
  -->
  <div class="todo-item" :class="{ completed: todo.completed }">

    <!-- 顯示模式（v-if / v-else 根據 isEditing 切換） -->
    <template v-if="!isEditing">
      <!--
        :checked 單向綁定目前的完成狀態
        @change 觸發時發出 toggle 事件，讓父元件去更新資料庫
      -->
      <input
        type="checkbox"
        :checked="todo.completed"
        @change="emit('toggle', todo.id)"
        class="checkbox"
      />
      <span class="todo-title">{{ todo.title }}</span>
      <!-- v-if 只有在有截止日時才顯示日期標籤 -->
      <span v-if="todo.dueDate" class="due-date">{{ formatDate(todo.dueDate) }}</span>
      <button class="btn-edit" @click="startEdit" title="編輯">✎</button>
      <button class="btn-delete" @click="emit('delete', todo.id)" title="刪除">✕</button>
    </template>

    <!-- 編輯模式 -->
    <template v-else>
      <input v-model="editTitle" class="input-edit-title" type="text" />
      <input v-model="editDueDate" class="input-edit-date" type="date" />
      <button class="btn-confirm" @click="confirmEdit" title="確認">✓</button>
      <button class="btn-cancel" @click="cancelEdit" title="取消">✕</button>
    </template>

  </div>
</template>

<style scoped>
.todo-item {
  background: #fff;
  border: 1px solid #dee2e6;
  border-radius: 8px;
  padding: 12px 14px;
  display: flex;
  align-items: center;
  gap: 10px;
  transition: opacity 0.2s;
}

.todo-item.completed {
  background: #f8f9fa;
  opacity: 0.65;
}

.checkbox {
  width: 16px;
  height: 16px;
  accent-color: #212529;
  flex-shrink: 0;
}

.todo-title {
  flex: 1;
  font-size: 14px;
}

.completed .todo-title {
  text-decoration: line-through;
  color: #adb5bd;
}

.due-date {
  font-size: 11px;
  color: #e67e22;
  background: #fff3cd;
  border-radius: 4px;
  padding: 2px 6px;
  white-space: nowrap;
}

.btn-edit, .btn-delete, .btn-confirm, .btn-cancel {
  background: none;
  border: none;
  font-size: 13px;
  padding: 2px 4px;
}

.btn-edit    { color: #adb5bd; }
.btn-delete  { color: #dc3545; }
.btn-confirm { color: #28a745; }
.btn-cancel  { color: #dc3545; }

.input-edit-title {
  flex: 1;
  border: 1px solid #dee2e6;
  border-radius: 4px;
  padding: 4px 8px;
  font-size: 14px;
}

.input-edit-date {
  border: 1px solid #dee2e6;
  border-radius: 4px;
  padding: 4px 6px;
  font-size: 12px;
}
</style>
