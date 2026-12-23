<script setup>
// 체결 라인 8대. 넓은 화면은 3D로, 좁거나 3D를 쓸 수 없는 환경은 글자판으로 같은 내용을 보여 준다.
import { computed, defineAsyncComponent, onScopeDispose, ref } from 'vue'
import StationTag from './StationTag.vue'
import { useAlertSpots } from '@/composables/useAlertSpots'
import { useLastProducts } from '@/composables/useLastProducts'
import { useOnlineIds } from '@/composables/useMachines'
import { describeStation } from '@/lib/station'

const props = defineProps({
  machines: { type: Array, required: true },
  incidents: { type: Array, required: true }
})

const SEATS = 8 // 장면에 놓을 수 있는 설비 수
const failed = ref(false)
// three.js가 커서 3D를 그리는 폭에서만 받는다
const LineScene = defineAsyncComponent({
  loader: () => import('./LineScene.vue'),
  onError: (error, retry, fail) => {
    failed.value = true
    fail()
  }
})
const wide = matchMedia('(min-width: 800px)')
const isWide = ref(wide.matches)
const onWidth = () => (isWide.value = wide.matches)
wide.addEventListener('change', onWidth)
onScopeDispose(() => wide.removeEventListener('change', onWidth))
const is3d = computed(() => isWide.value && !failed.value && props.machines.length <= SEATS)

const spots = useAlertSpots(() => props.incidents)
const products = useLastProducts()
const online = useOnlineIds()
const stations = computed(() =>
  props.machines.map((machine) => {
    const incident = props.incidents.find((i) => i.machineId === machine.id) ?? null
    const context = { incident, spot: spots[incident?.id] ?? null, product: products.value[machine.id] ?? null }
    return { ...machine, ...context, ...describeStation(machine, { ...context, connected: online.value.includes(machine.id) }) }
  })
)
</script>

<template>
  <section class="card line">
    <div class="card-head">
      <h2>체결 라인</h2>
      <ul class="legend small sub" aria-label="색이 뜻하는 것">
        <li><i class="round" style="background: var(--lamp-ok)" />가동</li>
        <li><i class="round" style="background: var(--lamp-info)" />시험 가동</li>
        <li><i style="background: var(--lamp-bad)" />NOK, 이상 정지</li>
        <li><i style="background: var(--lamp-warn)" />SPC 이상</li>
        <li v-if="is3d">깜빡이면 미접수</li>
      </ul>
    </div>
    <div v-if="is3d" class="scene"><LineScene :key="stations.length" :stations="stations" @fail="failed = true" /></div>
    <ul v-else class="board">
      <li v-for="station in stations" :key="station.id">
        <RouterLink :to="`/machines/${station.id}`" class="cover">{{ station.id }}</RouterLink>
        <StationTag :station="station" />
      </li>
    </ul>
  </section>
</template>

<style scoped>
.line {
  overflow: hidden;
}
.card-head {
  margin-bottom: 0;
  padding: 12px 24px;
}
.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
}
.legend li {
  display: flex;
  align-items: center;
  gap: 6px;
}
.legend i {
  width: 10px;
  height: 10px;
  border-radius: 2px;
}
.legend .round {
  border-radius: 50%;
}
/* 3D를 받는 동안에도 자리를 지켜 아래 내용이 밀리지 않는다. 높이는 요약 줄 아래로 첫 화면에 다 들어오는 만큼 */
.scene {
  position: relative;
  aspect-ratio: 1.74;
  width: 100%;
  min-height: 540px;
  max-height: max(540px, calc(100vh - 288px));
  background: #14171b;
}
.board {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border-top: 1px solid var(--hairline);
}
.board li {
  position: relative;
  display: grid;
  align-content: start;
  gap: 4px;
  min-width: 0;
  padding: 12px 8px 16px 16px;
  border-left: 1px solid var(--hairline);
  font-size: 14px;
  line-height: 20px;
}
.board li:nth-child(4n + 1) {
  border-left: 0;
}
.board li:nth-child(n + 5) {
  border-top: 1px solid var(--hairline);
}
.cover {
  font-weight: 600;
}
.cover::after {
  content: '';
  position: absolute;
  inset: 0;
}
@media (max-width: 560px) {
  .board {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .board li:nth-child(n + 3) {
    border-top: 1px solid var(--hairline);
  }
  .board li:nth-child(odd) {
    border-left: 0;
  }
}
</style>
