import { createRouter, createWebHistory } from 'vue-router'
import { onSessionExpired } from '@/api/http'
import { endSession, restoreSession, session } from '@/composables/useSession'
import AppShell from '@/components/AppShell.vue'

const HOME = '/me' // 업무 화면이 생기면 여기만 바꾼다
const page = (path, title, component) => ({ path, component, meta: { title } })

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', component: () => import('@/views/LoginView.vue'), meta: { title: '로그인', visitor: true } },
    { path: '/signup', component: () => import('@/views/SignupView.vue'), meta: { title: '회원가입', visitor: true } },
    {
      path: '/',
      component: AppShell,
      children: [
        { path: '', redirect: HOME },
        page('me', '내 정보', () => import('@/views/ProfileView.vue')),
        page(':path(.*)*', '없는 화면', () => import('@/views/NotFoundView.vue'))
      ]
    }
  ],
  scrollBehavior: (to, from, saved) => saved ?? (to.path === from.path ? false : { top: 0 })
})

router.beforeEach(async (to) => {
  await restoreSession()
  if (to.meta.visitor) return session.user ? HOME : true
  if (!session.user) return { path: '/login', query: to.path === HOME ? {} : { redirect: to.fullPath } }
})

router.afterEach((to) => {
  document.title = `${to.meta.title} | LINEYE`
})

onSessionExpired((code) => {
  if (!session.user) return
  endSession()
  const reason = code === 'ACCOUNT_CHANGED' ? 'switched' : 'expired'
  router.push({ path: '/login', query: { redirect: router.currentRoute.value.fullPath, [reason]: 1 } })
})
