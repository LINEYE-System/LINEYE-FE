<script setup>
import { computed } from 'vue'
import { api } from '@/api'
import HousingDrawing from '@/components/HousingDrawing.vue'
import ListState from '@/components/ListState.vue'
import LiveStatus from '@/components/LiveStatus.vue'
import PageHeader from '@/components/PageHeader.vue'
import ProductActions from '@/components/ProductActions.vue'
import RunLink from '@/components/RunLink.vue'
import ScrewMark from '@/components/ScrewMark.vue'
import StatusTag from '@/components/StatusTag.vue'
import { POLL, usePolling } from '@/composables/usePolling'
import { session } from '@/composables/useSession'
import { measure, metricNames } from '@/lib/format'
import { ALERT_TYPE, INSPECTION_RESULT, POSITION, PRODUCT_STATUS, QUALITY_EVENT, SPC_STATUS } from '@/lib/labels'
import { compactTime, fullTime } from '@/lib/time'

const props = defineProps({ productId: { type: String, required: true } })
const state = usePolling(() => api.product(props.productId), { interval: POLL.list })
const isQuality = session.user.role === 'QUALITY'

const product = computed(() => state.data?.product)
const incidentIds = computed(() => [...new Set(state.data.alerts.map((a) => a.incidentId))])
/** 자동으로 한 일은 담당자가 없다. 검사 기록에는 결과를 붙인다 */
const events = computed(() =>
  state.data.qualityEvents.toReversed().map((event) => ({
    ...event,
    result: state.data.inspections.find((i) => i.id === event.inspectionId)?.result
  }))
)
</script>

<template>
  <PageHeader :title="productId" :back="{ to: '/products', label: '제품 품질' }">
    <template #beside><StatusTag v-if="product" :of="PRODUCT_STATUS" :value="product.status" /></template>
    <LiveStatus :state="state" />
    <template v-if="product" #meta>
      <span>설비 <RouterLink :to="`/machines/${product.machineId}`" class="link num">{{ product.machineId }}</RouterLink></span>
      <span>생산 <span class="num">{{ fullTime(product.createdAt) }}</span></span>
      <span v-if="incidentIds.length">
        대응 건 <RouterLink v-for="id in incidentIds" :key="id" :to="`/alerts/${id}`" class="link num gap">#{{ id }}</RouterLink>
      </span>
    </template>
  </PageHeader>

  <ListState :state="state" :rows="10">
    <div class="split">
      <div class="stack">
        <section class="card card-pad top">
          <HousingDrawing :left="product.leftResult" :right="product.rightResult" />
          <div>
            <h2>{{ product.holdReason ? '보류 사유' : '체결 결과' }}</h2>
            <p v-if="product.holdReason">{{ product.holdReason }}</p>
            <p v-else class="sub">좌측 {{ product.leftResult ?? '미체결' }}, 우측 {{ product.rightResult ?? '미체결' }}</p>
          </div>
        </section>

        <section class="card">
          <h2 class="pad">체결 작업</h2>
          <div v-if="state.data.runs.length" class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th scope="col">위치</th><th scope="col">장비 판정</th><th scope="col" class="right">토크</th><th scope="col" class="right">회전각</th>
                  <th scope="col" class="right">체결 시간</th><th scope="col">SPC</th><th scope="col">끝난 시각</th><th scope="col">작업</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="run in state.data.runs" :key="run.runId">
                  <td>{{ POSITION[run.position] }}</td>
                  <td><ScrewMark :result="run.result" /></td>
                  <td class="right nowrap">{{ measure('FINAL_TORQUE', run.finalTorqueNm) }}</td>
                  <td class="right nowrap">{{ measure('FINAL_ANGLE', run.finalAngleDeg) }}</td>
                  <td class="right nowrap">{{ measure('TOTAL_TIME', run.totalTimeSec) }}</td>
                  <td><StatusTag :of="SPC_STATUS" :value="run.spcStatus" /></td>
                  <td class="nowrap num" :title="fullTime(run.endedAt)">{{ compactTime(run.endedAt) }}</td>
                  <td><RunLink :run-id="run.runId" /></td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-else class="empty sub">아직 체결한 작업이 없습니다</p>
        </section>

        <section v-if="state.data.alerts.length" class="card">
          <h2 class="pad">경보</h2>
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th scope="col">발생 시각</th><th scope="col">유형</th><th scope="col">벗어난 지표</th><th scope="col">대응 건</th></tr></thead>
              <tbody>
                <tr v-for="alert in state.data.alerts" :key="alert.id">
                  <td class="nowrap num">{{ fullTime(alert.occurredAt) }}</td>
                  <td><StatusTag :of="ALERT_TYPE" :value="alert.type" /></td>
                  <td>{{ alert.metrics.length ? metricNames(alert.metrics) : '–' }}</td>
                  <td><RouterLink :to="`/alerts/${alert.incidentId}`" class="link num">#{{ alert.incidentId }}</RouterLink></td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <div class="stack">
        <ProductActions v-if="isQuality" :detail="state.data" @changed="state.reload({ quiet: true })" />
        <section class="card card-pad">
          <div class="card-head"><h2>품질 이력</h2></div>
          <p v-if="!events.length" class="sub">아직 기록이 없습니다</p>
          <ol v-else class="events">
            <li v-for="event in events" :key="event.id">
              <p class="head">
                <strong>{{ QUALITY_EVENT[event.eventType] }}</strong>
                <StatusTag v-if="event.result" :of="INSPECTION_RESULT" :value="event.result" />
              </p>
              <p class="sub prose">{{ event.reason }}</p>
              <p class="small muted">{{ event.actorName ?? '시스템' }}, <span class="num">{{ fullTime(event.occurredAt) }}</span></p>
            </li>
          </ol>
        </section>
      </div>
    </div>
  </ListState>
</template>

<style scoped>
.split {
  grid-template-columns: minmax(0, 1fr) 320px;
}
.top {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  align-items: center;
  gap: 32px;
}
.top h2 {
  margin-bottom: 4px;
}
.pad {
  padding: 20px 24px 8px;
}
.empty {
  padding: 16px 24px 32px;
}
.gap {
  margin-right: 4px;
}
.events {
  display: grid;
  gap: 16px;
  font-size: 14px;
  line-height: 20px;
}
.events li {
  display: grid;
  gap: 2px;
}
.events li + li {
  padding-top: 16px;
  border-top: 1px solid var(--hairline);
}
.events strong {
  font-weight: 600;
}
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
@media (max-width: 1300px) {
  .table :is(th, td):not(:first-child, :last-child) {
    padding-inline: 8px; /* 작업 칸까지 한눈에 들어오게 */
  }
}
@media (max-width: 1100px) {
  .split {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 640px) {
  .top {
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
  }
}
</style>
