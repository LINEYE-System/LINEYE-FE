<script setup>
// 설비 화면들이 함께 쓰는 머리말. 설비를 바꿔도 보던 탭은 그대로 둔다.
import { computed } from 'vue'
import LiveStatus from './LiveStatus.vue'
import MachineState from './MachineState.vue'
import PageHeader from './PageHeader.vue'
import TabNav from './TabNav.vue'
import { lastMachineId } from '@/composables/useMachineId'
import { useMachines } from '@/composables/useMachines'
import { session } from '@/composables/useSession'
import { MACHINE_IDS } from '@/lib/labels'

const props = defineProps({
  machineId: { type: String, required: true },
  tab: { type: String, required: true },
  state: { type: Object, required: true }
})
if (MACHINE_IDS.includes(props.machineId)) lastMachineId.value = props.machineId

// SPC 관리도(S02-SPC)와 시험 가동(S08)이 생기면 여기에 탭을 더한다
const TABS = [
  { key: '', label: '상태' },
  { key: 'control', label: '제어' }
]
const isQuality = session.user.role === 'QUALITY'
const pathOf = (id, key) => (key ? `/machines/${id}/${key}` : `/machines/${id}`)
const tabs = computed(() => TABS.map((tab) => ({ ...tab, to: pathOf(props.machineId, tab.key) })))

const machines = useMachines()
const machineOf = (id) => (id === props.machineId && props.state.data) || machines.value[id]
</script>

<template>
  <PageHeader :title="`설비 ${machineId}`">
    <template #beside>
      <span v-if="state.data" class="sub">{{ state.data.name }}</span>
      <nav class="switcher" aria-label="설비 선택">
        <RouterLink v-for="id in MACHINE_IDS" :key="id" :to="pathOf(id, tab)" class="num" :aria-current="id === machineId ? 'page' : undefined">
          <MachineState v-if="machineOf(id)" :machine="machineOf(id)" lamp-only />{{ id }}
        </RouterLink>
      </nav>
    </template>
    <LiveStatus :state="state" />
  </PageHeader>
  <TabNav v-if="isQuality" class="tabs" :tabs="tabs" :current="tab" label="설비 화면" />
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
