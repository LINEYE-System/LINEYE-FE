import { createRouter, createWebHistory } from 'vue-router'

export const router = createRouter({
  history: createWebHistory(),
  routes: [{ path: '/:path(.*)*', component: () => import('@/views/NotFoundView.vue'), meta: { title: '없는 화면' } }]
})

router.afterEach((to) => {
  document.title = `${to.meta.title} | LINEYE`
})
