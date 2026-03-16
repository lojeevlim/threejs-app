// src/router/index.ts
import { createRouter, createWebHistory } from 'vue-router'
import Main from '../views/mainView.vue'

const routes = [
  { path: '/', name: 'Home', component: Main },
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router