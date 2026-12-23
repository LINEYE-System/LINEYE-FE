<script setup>
// 설비 화면들이 함께 쓰는 머리말. 설비를 바꿔도 보던 탭은 그대로 둔다.
import { computed } from 'vue'
import LiveStatus from './LiveStatus.vue'
import MachineState from './MachineState.vue'
import PageHeader from './PageHeader.vue'
import TabNav from './TabNav.vue'
import { lastMachineId } from '@/composables/useMachineId'
import { machineIds, useMachines } from '@/composables/useMachines'
import { session } from '@/composables/useSession'

const props = defineProps({
  machineId: { type: String, required: true },
  tab: { type: String, required: true },
  /** 이 화면이 부르는 조회. 갱신 시각을 보여 준다 */
  state: { type: Object, required: true },
  /** 화면이 따로 받은 설비 상태. 설비 목록(15초)보다 새 값이라 있으면 이것을 쓴다 */
  machine: { type: Object, default: null }
})
if (machineIds.value.includes(props.machineId)) lastMachineId.value = props.machineId

const TABS = [
  { key: '', label: '상태' },
  { key: 'spc', label: 'SPC 관리도' },
  { key: 'control', label: '제어', role: 'QUALITY' }, // 명령은 품질 담당자만 보낸다
  { key: 'tests', label: '시험 가동' }
]
const pathOf = (id, key) => (key ? `/machines/${id}/${key}` : `/machines/${id}`)
const tabs = computed(() =>
  TABS.filter((tab) => !tab.role || tab.role === session.user.role).map((tab) => ({ ...tab, to: pathOf(props.machineId, tab.key) }))
)

const { machines } = useMachines()
const machineOf = (id) => (id === props.machineId && props.machine) || machines.value.find((m) => m.id === id)
</script>

<template>
  <PageHeader :title="`설비 ${machineId}`">
    <template #beside>
      <span v-if="machineOf(machineId)" class="sub">{{ machineOf(machineId).name }}</span>
      <nav class="switcher" aria-label="설비 선택">
        <RouterLink v-for="id in machineIds" :key="id" :to="pathOf(id, tab)" class="num" :aria-current="id === machineId ? 'page' : undefined">
          <MachineState v-if="machineOf(id)" :machine="machineOf(id)" lamp-only />{{ id }}
        </RouterLink>
      </nav>
    </template>
    <LiveStatus :state="state" />
  </PageHeader>
  <TabNav class="tabs" :tabs="tabs" :current="tab" label="설비 화면" />
</template>

<style scoped>
.switcher {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  margin-left: 8px;
  padding: 4px;
  border-radius: var(--radius);
  background: var(--raised);
}
.switcher a {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: var(--radius-s);
  color: var(--text-2);
  font-size: 14px;
  line-height: 20px;
  transition:
    background-color var(--fast) var(--ease),
    color var(--fast) var(--ease);
}
.switcher a:hover {
  color: var(--text);
}
.switcher a[aria-current] {
  background: var(--surface);
  color: var(--text);
  font-weight: 600;
}
.tabs {
  margin-bottom: 16px;
}
@media (max-width: 640px) {
  .switcher {
    margin-left: 0;
  }
}
</style>
