<script setup>
import StatusTag from './StatusTag.vue'
import { ANALYSIS_STATUS, RESPONSE_STATUS, TEST_STATUS } from '@/lib/labels'
import { fullTime, shortTime } from '@/lib/time'

defineProps({ detail: { type: Object, required: true } })
</script>

<template>
  <div class="stack">
    <section class="card">
      <h2 class="pad">조치 기록</h2>
      <ul v-if="detail.responses.length" class="rows">
        <li v-for="record in detail.responses" :key="record.id">
          <RouterLink :to="`/responses/${record.id}`" class="main">{{ record.title }}</RouterLink>
          <StatusTag :of="RESPONSE_STATUS" :value="record.status" />
          <p class="small muted">{{ record.authorName }}, <span class="num">{{ shortTime(record.updatedAt) }}</span></p>
        </li>
      </ul>
      <p v-else class="empty sub">작성된 조치 기록이 없습니다</p>
    </section>

    <section class="card">
      <h2 class="pad">AI 분석</h2>
      <ul v-if="detail.analyses.length" class="rows">
        <li v-for="analysis in detail.analyses" :key="analysis.id">
          <RouterLink :to="{ path: '/analysis', query: { id: analysis.id } }" class="main">{{ analysis.question }}</RouterLink>
          <StatusTag :of="ANALYSIS_STATUS" :value="analysis.status" />
          <p v-if="analysis.summary" class="small sub">{{ analysis.summary }}</p>
          <p class="small muted">{{ analysis.requesterName }}, <span class="num">{{ shortTime(analysis.createdAt) }}</span></p>
        </li>
      </ul>
      <p v-else class="empty sub">요청한 AI 분석이 없습니다</p>
    </section>

    <section v-if="detail.tests" class="card">
      <h2 class="pad">시험 가동</h2>
      <ul v-if="detail.tests.length" class="rows">
        <li v-for="test in detail.tests" :key="test.id">
          <RouterLink :to="`/machines/${detail.incident.machineId}/tests/${test.id}`" class="main num">시험 가동 #{{ test.id }}</RouterLink>
          <StatusTag :of="TEST_STATUS" :value="test.status" />
          <p class="small muted">
            {{ test.targetCount }}건 중 {{ test.completedCount }}건 체결, OK {{ test.okCount }}건, SPC 이상 {{ test.spcAbnormalCount }}건,
            <span class="num">{{ shortTime(test.startedAt) }}</span>
          </p>
        </li>
      </ul>
      <p v-else class="empty sub">시험 가동 기록이 없습니다</p>
    </section>

    <section class="card">
      <h2 class="pad">생산 지속 판단</h2>
      <ul v-if="detail.productionDecisions.length" class="rows">
        <li v-for="decision in detail.productionDecisions" :key="decision.id">
          <p class="prose">{{ decision.reason }}</p>
          <p class="small muted">{{ decision.actorName }}, <span class="num">{{ fullTime(decision.decidedAt) }}</span></p>
        </li>
      </ul>
      <p v-else class="empty sub">기록된 판단이 없습니다</p>
    </section>
  </div>
</template>

<style scoped>
.pad {
  padding: 20px 24px 8px;
}
.rows li {
  position: relative;
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 4px 16px;
  padding: 12px 24px 16px;
}
.rows li + li {
  border-top: 1px solid var(--hairline);
}
.rows p {
  grid-column: 1 / -1;
}
.main {
  font-weight: 500;
}
.main::after {
  content: '';
  position: absolute;
  inset: 0;
}
.rows li:has(.main):hover {
  background: var(--hover);
}
.empty {
  padding: 16px 24px 28px;
}
</style>
