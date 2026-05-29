<script setup>
// ref 用來建立響應式變數，值改變時 Vue 會自動更新畫面
import { ref } from 'vue'

// defineEmits 宣告這個元件會對父元件發出哪些事件
// 'add' 事件帶有 { title, dueDate } 物件，父元件（App.vue）監聽後去呼叫 API
const emit = defineEmits(['add'])

// 表單欄位的響應式狀態
const title = ref('')
const dueDate = ref('')

// 表單提交時執行
const handleSubmit = () => {
  // 防止提交空白標題（trim() 去掉前後空白）
  if (!title.value.trim()) return

  // 發出 add 事件，將使用者輸入的資料帶給父元件
  emit('add', {
    title: title.value.trim(),
    dueDate: dueDate.value || null,  // 沒填截止日就傳 null
  })

  // 提交成功後清空輸入欄
  title.value = ''
  dueDate.value = ''
}
</script>

<template>
  <!--
    @submit.prevent：監聽 submit 事件，.prevent 阻止瀏覽器預設的頁面跳轉行為
    v-model：雙向綁定，輸入框的值會同步到 ref 變數，變數改變時輸入框也跟著更新
  -->
  <form class="todo-form" @submit.prevent="handleSubmit">
    <input
      v-model="title"
      class="input-title"
      type="text"
      placeholder="輸入待辦事項..."
    />
    <input
      v-model="dueDate"
      class="input-date"
      type="date"
    />
    <button type="submit" class="btn-add">新增</button>
  </form>
</template>

<style scoped>
/* scoped 讓樣式只作用在這個元件，不影響其他元件 */
.todo-form {
  display: flex;
  gap: 8px;
  margin-bottom: 20px;
}

.input-title {
  flex: 1;
  border: 1px solid #dee2e6;
  border-radius: 6px;
  padding: 8px 12px;
  font-size: 14px;
}

.input-date {
  border: 1px solid #dee2e6;
  border-radius: 6px;
  padding: 8px 10px;
  font-size: 13px;
  color: #495057;
}

.btn-add {
  background: #212529;
  color: #fff;
  border: none;
  border-radius: 6px;
  padding: 8px 16px;
  font-size: 14px;
  white-space: nowrap;
}

.btn-add:hover {
  background: #343a40;
}
</style>
