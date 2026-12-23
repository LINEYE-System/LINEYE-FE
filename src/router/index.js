import { createRouter, createWebHistory } from 'vue-router'
import { onSessionExpired } from '@/api/http'
import { endSession, restoreSession, session } from '@/composables/useSession'
import AppShell from '@/components/AppShell.vue'

const HOME = '/dashboard'
const page = (path, title, component, props) => ({ path, component, props, meta: { title } })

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
        page('dashboard', '대시보드', () => import('@/views/DashboardView.vue')),
        page('machines/:machineId', '설비', () => import('@/views/MachineView.vue'), true),
        page('machines/:machineId/spc', 'SPC 관리도', () => import('@/views/SpcView.vue'), true),
        page('machines/:machineId/control', '설비 제어', () => import('@/views/ControlView.vue'), true),
        page('machines/:machineId/tests', '시험 가동', () => import('@/views/TestListView.vue'), true),
        page('machines/:machineId/tests/:testSessionId', '시험 가동 상세', () => import('@/views/TestSessionView.vue'), true),
        page('runs', '체결 이력', () => import('@/views/RunListView.vue')),
        page('runs/:runId', '체결 상세', () => import('@/views/RunDetailView.vue'), true),
        page('alerts', '이상 대응', () => import('@/views/IncidentListView.vue')),
        page('alerts/:incidentId', '이상 대응 상세', () => import('@/views/IncidentDetailView.vue'), true),
        page('products', '제품 품질', () => import('@/views/ProductListView.vue')),
        page('products/:productId', '제품 상세', () => import('@/views/ProductDetailView.vue'), true),
        page('responses', '조치 기록', () => import('@/views/ResponseListView.vue')),
        page('responses/new', '조치 기록 작성', () => import('@/views/ResponseCreateView.vue')),
        page('responses/:responseId', '조치 기록', () => import('@/views/ResponseDetailView.vue'), true),
        page('reviews/:responseId', '조치 보고 검토', () => import('@/views/ReviewView.vue'), true),
        page('analysis', 'AI 분석', () => import('@/views/AnalysisView.vue')),
        page('statistics', '품질 통계', () => import('@/views/StatisticsView.vue')),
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
