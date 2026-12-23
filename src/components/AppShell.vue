<script setup>
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ChartColumn, ClipboardPen, Drill, LayoutDashboard, ListOrdered, Menu, PackageCheck, ScanSearch, Siren, X } from '@lucide/vue'
import BrandLogo from './BrandLogo.vue'
import { ROLE } from '@/lib/labels'
import { useAction } from '@/composables/useAction'
import { lastMachineId } from '@/composables/useMachineId'
import { provideOpenIncidents } from '@/composables/useOpenIncidents'
import { logout, session } from '@/composables/useSession'

const route = useRoute()
const router = useRouter()
const { mine } = provideOpenIncidents()
const isPractice = import.meta.env.MODE === 'mock' // npm run dev:mock

const groups = computed(() => [
  {
    label: '공정 관제',
    items: [
      { to: '/dashboard', label: '대시보드', icon: LayoutDashboard },
      { to: `/machines/${lastMachineId.value}`, label: '설비', icon: Drill, active: /^\/machines/ },
      { to: '/runs', label: '체결 이력', icon: ListOrdered }
    ]
  },
  {
    label: '이상 처리',
    items: [
      { to: '/alerts', label: '이상 대응', icon: Siren, count: mine.value.length },
      { to: '/responses', label: '조치 기록', icon: ClipboardPen, active: /^\/(responses|reviews)/ },
      { to: '/products', label: '제품 품질', icon: PackageCheck }
    ]
  },
  {
    label: '분석',
    items: [
      { to: '/analysis', label: 'AI 분석', icon: ScanSearch },
      { to: '/statistics', label: '품질 통계', icon: ChartColumn }
    ]
  }
])
const isActive = (item) => (item.active ?? new RegExp(`^${item.to}`)).test(route.path)

const open = ref(false)
watch(() => route.fullPath, () => (open.value = false))

// 화면이 바뀌면 초점도 본문으로 옮긴다. 키보드와 화면 낭독기가 새 내용부터 읽는다
const main = useTemplateRef('main')
watch(() => route.path, () => nextTick(() => main.value?.focus({ preventScroll: true })))

const leave = useAction(async () => {
  await logout()
  router.push('/login')
})
</script>

<template>
  <div v-if="session.user" class="shell">
    <a class="skip" href="#main">본문으로 건너뛰기</a>
    <aside :class="{ open }" aria-label="메뉴와 계정" @keydown.esc="open = false">
      <div class="brand">
        <RouterLink to="/" aria-label="LINEYE 첫 화면"><BrandLogo /></RouterLink>
        <button class="btn quiet toggle" type="button" :aria-expanded="open" aria-controls="menu" @click="open = !open">
          <component :is="open ? X : Menu" :size="18" :stroke-width="1.75" aria-hidden="true" />메뉴
        </button>
      </div>
      <div id="menu" class="menu">
        <nav aria-label="주 메뉴">
          <section v-for="group in groups" :key="group.label">
            <p class="small muted">{{ group.label }}</p>
            <RouterLink
              v-for="item in group.items"
              :key="item.label"
              :to="item.to"
              class="item"
              :class="{ active: isActive(item) }"
              :aria-current="isActive(item) ? 'page' : undefined"
            >
              <component :is="item.icon" :size="18" :stroke-width="1.5" aria-hidden="true" />
              <span class="name">{{ item.label }}</span>
              <span v-if="item.count" class="count num">
                {{ item.count }}<span class="sr-only">건이 내 차례입니다</span>
              </span>
            </RouterLink>
          </section>
        </nav>
        <div class="user">
          <p v-if="isPractice" class="note small practice">연습용 서버를 함께 쓰는 중입니다. 꺼져 있는 설비의 상태와 시험 가동은 실제 기록이 아닙니다.</p>
          <p>{{ session.user.name }}</p>
          <p class="small muted">{{ ROLE[session.user.role] }}</p>
          <div class="links small">
            <RouterLink to="/me" class="link">내 정보</RouterLink>
            <button class="link" type="button" :disabled="leave.busy" @click="leave.run()">로그아웃</button>
          </div>
          <p v-if="leave.error" class="small bad" role="alert">로그아웃하지 못했습니다. {{ leave.error.message }}</p>
        </div>
      </div>
    </aside>
    <main id="main" ref="main" tabindex="-1">
      <RouterView v-slot="{ Component }">
        <component :is="Component" :key="route.path" />
      </RouterView>
    </main>
  </div>
</template>

<style scoped>
.shell {
  display: grid;
  grid-template-columns: 260px minmax(0, 1fr);
  min-height: 100dvh;
}
.skip {
  position: fixed;
  top: 8px;
  left: 8px;
  z-index: 50;
  padding: 8px 16px;
  border-radius: var(--radius);
  background: var(--text);
  color: var(--on-accent);
  transform: translateY(-64px);
}
.skip:focus {
  transform: none;
}
aside {
  position: sticky;
  top: 0;
  display: flex;
  flex-direction: column;
  height: 100dvh;
  border-right: 1px solid var(--hairline);
  background: var(--side);
}
.brand {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 16px 12px;
}
.toggle {
  display: none;
}
.menu {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: space-between;
  min-height: 0;
  overflow-y: auto;
}
nav {
  display: grid;
  gap: 20px;
  padding: 8px 8px 24px;
}
section {
  display: grid;
  gap: 2px;
}
section > p {
  padding: 0 8px 4px;
}
.item {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 8px;
  border-radius: var(--radius);
  transition: background-color var(--fast) var(--ease);
}
.item:hover {
  background: var(--hover);
}
.item.active {
  background: var(--raised);
  font-weight: 600;
}
.name {
  flex: 1;
}
.count {
  min-width: 20px;
  padding: 0 6px;
  border-radius: var(--radius-full);
  background: var(--accent);
  color: var(--on-accent);
  font-size: 12px;
  line-height: 20px;
  font-weight: 600;
  text-align: center;
}
.user {
  margin: 0 8px;
  padding: 16px 8px 20px;
  border-top: 1px solid var(--hairline);
  line-height: 20px;
}
.practice {
  margin-bottom: 16px;
  padding: 8px 12px;
}
.links {
  display: flex;
  gap: 16px;
  margin-top: 8px;
}
.links button {
  padding: 0;
  border: 0;
  background: none;
}
main {
  width: 100%;
  max-width: 1560px;
  padding: 24px 32px 64px;
  outline: none;
}

@media (max-width: 1023px) {
  .shell {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto 1fr;
  }
  aside {
    z-index: 30;
    height: auto;
    border-right: 0;
    border-bottom: 1px solid var(--hairline);
  }
  .brand {
    padding: 8px 12px 8px 20px;
  }
  .toggle {
    display: inline-flex;
  }
  .menu {
    display: none;
  }
  aside.open {
    height: 100dvh;
  }
  aside.open .menu {
    display: flex;
  }
  main {
    padding: 20px 16px 48px;
  }
}
</style>
