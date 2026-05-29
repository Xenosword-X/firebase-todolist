// Vue 應用程式的入口點
import { createApp } from 'vue'
import './style.css'   // 引入全域樣式
import App from './App.vue'

// createApp 建立應用實例，mount 掛載到 index.html 的 <div id="app">
createApp(App).mount('#app')
