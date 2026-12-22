<script setup>
// 조치 기록과 검토 화면 옆에 두는 대응 건 요약
import RunLink from './RunLink.vue'
import StatusTag from './StatusTag.vue'
import { metricNames } from '@/lib/format'
import { ALERT_TYPE, INCIDENT_STATUS, POSITION } from '@/lib/labels'
import { fullTime, shortTime } from '@/lib/time'

defineProps({ detail: { type: Object, required: true } })
const RECENT = 6
</script>

<template>
  <section class="card card-pad">
    <div class="card-head">
      <h2><RouterLink :to="`/alerts/${detail.incident.id}`" class="link num">대응 건 #{{ detail.incident.id }}</RouterLink></h2>
      <StatusTag :of="INCIDENT_STATUS" :value="detail.incident.status" />
    </div>
    <dl class="facts">
      <dt>설비</dt>
      <dd>{{ detail.incident.machineId }}</dd>
      <dt>담당자</dt>
      <dd>{{ detail.incident.assigneeName ?? '–' }}</dd>
      <dt>첫 경보</dt>
      <dd class="num">{{ fullTime(detail.incident.firstAt) }}</dd>
      <dt>최근 경보</dt>
      <dd class="num">{{ fullTime(detail.incident.lastAt) }}</dd>
      <dt>연결된 제품</dt>
      <dd>
        <RouterLink :to="{ path: `/alerts/${detail.incident.id}`, query: { tab: 'products' } }" class="link">{{ detail.relatedProductCount }}개</RouterLink>
      </dd>
    </dl>
    <h3>최근 경보 {{ Math.min(RECENT, detail.alerts.length) }}건</h3>
    <ul>
      <li v-for="alert in detail.alerts.slice(-RECENT).reverse()" :key="alert.id">
        <StatusTag :of="ALERT_TYPE" :value="alert.type" />
        <span class="small sub">
          {{ POSITION[detail.runs.find((r) => r.runId === alert.runId)?.position] }}
          {{ alert.metrics.length ? metricNames(alert.metrics) : '' }}
        </span>
        <span class="small muted num">{{ shortTime(alert.occurredAt) }}</span>
        <RunLink :run-id="alert.runId" />
      </li>
    </ul>
  </section>
</template>

<style scoped>
h3 {
  margin: 20px 0 4px;
}
li {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 8px;
  padding: 8px 0;
}
li + li {
  border-top: 1px solid var(--hairline);
}
</style>
