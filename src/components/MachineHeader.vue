<script setup>
// 설비 화면의 머리말. 다른 설비로 바로 옮겨 갈 수 있다.
import LiveStatus from './LiveStatus.vue'
import MachineState from './MachineState.vue'
import PageHeader from './PageHeader.vue'
import { lastMachineId } from '@/composables/useMachineId'
import { useMachines } from '@/composables/useMachines'
import { MACHINE_IDS } from '@/lib/labels'

const props = defineProps({
  machineId: { type: String, required: true },
  state: { type: Object, required: true }
})
if (MACHINE_IDS.includes(props.machineId)) lastMachineId.value = props.machineId

const machines = useMachines()
const machineOf = (id) => (id === props.machineId && props.state.data) || machines.value[id]
</script>

<template>
  <PageHeader :title="`설비 ${machineId}`">
    <template #beside>
      <span v-if="state.data" class="sub">{{ state.data.name }}</span>
      <nav class="switcher" aria-label="설비 선택">
        <RouterLink v-for="id in MACHINE_IDS" :key="id" :to="`/machines/${id}`" class="num" :aria-current="id === machineId ? 'page' : undefined">
          <MachineState v-if="machineOf(id)" :machine="machineOf(id)" lamp-only />{{ id }}
        </RouterLink>
      </nav>
    </template>
    <LiveStatus :state="state" />
  </PageHeader>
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
@media (max-width: 640px) {
  .switcher {
    margin-left: 0;
  }
}
</style>
