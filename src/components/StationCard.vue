<script setup>
// 가까이 본 설비의 설명. 상태, 이상이 난 자리, 마지막 제품을 글로 적는다
import { computed } from 'vue'
import { X } from '@lucide/vue'
import MachineState from './MachineState.vue'
import ProductLink from './ProductLink.vue'
import RunLink from './RunLink.vue'
import ScrewMark from './ScrewMark.vue'
import { INCIDENT_STATUS, POSITION } from '@/lib/labels'
import { spotText } from '@/lib/station'
import { fullTime, shortTime } from '@/lib/time'

const props = defineProps({ station: { type: Object, required: true } })
defineEmits(['close'])

const spot = computed(() => props.station.spot)
const counts = computed(() => {
  const { L, R } = spot.value.counts
  return `좌측 ${L}건, 우측 ${R}건`
})
</script>

<template>
  <section class="card-view" :aria-label="`${station.id} 자세히`">
    <header>
      <h3>{{ station.id }}</h3>
      <MachineState :machine="station" />
      <button class="close" type="button" aria-label="전체 보기로 돌아가기" @click="$emit('close')"><X :size="18" :stroke-width="1.5" aria-hidden="true" /></button>
      <p class="small sub">마지막 통신 <span class="num">{{ fullTime(station.lastSeenAt) }}</span></p>
    </header>

    <div v-if="station.incident" class="part">
      <p class="lead" :class="station.fault.tone">{{ spot ? spotText(spot, { detail: true }) : '이상 위치를 읽는 중' }}</p>
      <dl class="facts">
        <template v-if="spot">
          <dt>제품</dt>
          <dd><ProductLink :product-id="spot.productId" class="link" /></dd>
          <dt>작업</dt>
          <dd><RunLink :run-id="spot.runId" /></dd>
          <dt>발생</dt>
          <dd class="num">{{ fullTime(spot.occurredAt) }}</dd>
          <dt>경보</dt>
          <dd>{{ counts }}</dd>
        </template>
        <dt>대응</dt>
        <dd>
          #{{ station.incident.id }} {{ INCIDENT_STATUS[station.incident.status].label
          }}{{ station.incident.assigneeName ? `, ${station.incident.assigneeName}` : '' }}
        </dd>
      </dl>
    </div>

    <div v-if="station.product" class="part">
      <p class="small sub">마지막 제품 <ProductLink :product-id="station.product.id" class="link" />, <span class="num">{{ shortTime(station.product.createdAt) }}</span></p>
      <ul class="screws">
        <li v-for="(result, side) in { L: station.product.leftResult, R: station.product.rightResult }" :key="side">
          <span class="muted">{{ POSITION[side] }}</span> <ScrewMark :result="result" />
        </li>
      </ul>
    </div>

    <div class="actions">
      <RouterLink v-if="station.incident" :to="`/alerts/${station.incident.id}`" class="btn small primary">대응 건 열기</RouterLink>
      <RouterLink :to="`/machines/${station.id}`" class="btn small">설비 화면</RouterLink>
    </div>
  </section>
</template>

<style scoped>
.card-view {
  display: grid;
  gap: 16px;
  padding: 16px 20px 20px;
  overflow-y: auto;
  border: 1px solid var(--hairline);
  border-radius: var(--radius-l);
  background: rgb(27 27 27 / 92%);
  color: var(--text);
}
header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
  font-size: 14px;
  line-height: 20px;
}
header p {
  flex-basis: 100%;
}
h3 {
  font-size: 20px;
  line-height: 28px;
}
.close {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  margin: 0 -8px 0 auto;
  padding: 0;
  border: 0;
  border-radius: var(--radius);
  background: transparent;
  color: var(--text-2);
}
.close:hover {
  background: var(--hover);
}
.part {
  display: grid;
  gap: 8px;
  padding-top: 16px;
  border-top: 1px solid var(--hairline);
}
.lead {
  font-size: 14px;
  line-height: 20px;
  font-weight: 600;
}
/* 어두운 바탕에서는 흰 버튼이 주된 행동이라, 올렸을 때 어두운 막을 얹는다 */
.btn.primary:hover {
  --tint: rgb(0 0 0 / 10%);
}
.screws {
  display: flex;
  gap: 24px;
  font-size: 14px;
  line-height: 20px;
}
.screws li {
  display: flex;
  gap: 8px;
}
</style>
