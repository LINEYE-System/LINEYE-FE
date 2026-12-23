<script setup>
import { computed } from 'vue'
import { api } from '@/api'
import ListState from '@/components/ListState.vue'
import PageHeader from '@/components/PageHeader.vue'
import ProductLink from '@/components/ProductLink.vue'
import ScrewMark from '@/components/ScrewMark.vue'
import StatusTag from '@/components/StatusTag.vue'
import StepProfile from '@/components/StepProfile.vue'
import { usePolling } from '@/composables/usePolling'
import { session } from '@/composables/useSession'
import { METRICS, measure, metricNames, shortId } from '@/lib/format'
import { ALERT_TYPE, MODE, POSITION, SPC_STATUS } from '@/lib/labels'
import { fullTime } from '@/lib/time'

const props = defineProps({ runId: { type: String, required: true } })
const state = usePolling(() => api.run(props.runId))
const run = computed(() => state.data?.run)

/** 세 지표를 늘 같은 순서로 쓴다. SPC 평가 기록이 없으면 측정값만 나온다 */
const metrics = computed(() =>
  Object.entries(METRICS).map(([key, { label, field }]) => ({
    key,
    label,
    value: run.value[field],
    evaluation: state.data.evaluations.find((e) => e.metric === key)
  }))
)
const chartOf = (metric) => {
  const { machineId, position, mode } = run.value
  return { path: `/machines/${machineId}/spc`, query: { position, metric, mode } }
}
</script>

<template>
  <PageHeader :title="`체결 작업 ${shortId(runId)}`" :back="{ to: '/runs', label: '체결 이력' }">
    <template v-if="run" #beside>
      <ScrewMark :result="run.result" />
      <StatusTag v-if="run.mode === 'TEST'" :of="{ TEST: { label: MODE.TEST, tone: 'info' } }" value="TEST" />
    </template>
    <template #meta><span class="mono">{{ runId }}</span></template>
  </PageHeader>

  <ListState :state="state" :rows="10">
    <div class="split">
      <div class="stack">
        <section class="card">
          <h2 class="pad">단계별 측정값</h2>
          <StepProfile v-if="state.data.steps.length" :steps="state.data.steps" />
          <p v-else class="empty sub">단계별 기록이 없습니다</p>
          <p class="small muted foot">설비가 보낸 원본 값입니다. OK와 NOK는 설비가 내린 판정이고 아래 SPC 평가와는 별개입니다.</p>
        </section>

        <section class="card">
          <div class="card-head pad">
            <h2>SPC 평가</h2>
            <StatusTag :of="SPC_STATUS" :value="run.spcStatus" />
          </div>
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th scope="col">지표</th><th scope="col" class="right">측정값</th><th scope="col">관리한계</th>
                  <th scope="col" class="right">직전 작업과의 차이</th><th scope="col">차이 판정</th><th scope="col">비고</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="{ key, label, value, evaluation } in metrics" :key="key">
                  <th scope="row" class="nowrap"><RouterLink :to="chartOf(key)" class="link">{{ label }}</RouterLink></th>
                  <td class="right nowrap">{{ measure(key, value) }}</td>
                  <template v-if="evaluation">
                    <td><StatusTag :of="SPC_STATUS" :value="evaluation.iSignal" /></td>
                    <td class="right nowrap">{{ measure(key, evaluation.mrValue) }}</td>
                    <td><StatusTag :of="SPC_STATUS" :value="evaluation.mrSignal" /></td>
                    <td class="text sub">{{ evaluation.reason }}</td>
                  </template>
                  <td v-else colspan="4" class="muted">평가 기록 없음</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="small muted foot">관리한계는 정상 작업에서 구한 범위입니다. 값이 범위를 벗어나거나 직전 작업과 크게 달라지면 이상으로 봅니다. 지표를 누르면 관리도에서 최근 흐름을 볼 수 있습니다.</p>
        </section>

        <section class="card">
          <h2 class="pad">경보</h2>
          <div v-if="state.data.alerts.length" class="table-wrap">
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
          <p v-else class="empty sub">이 작업에서 난 경보가 없습니다</p>
        </section>
      </div>

      <div class="stack">
        <section class="card card-pad">
          <dl class="facts">
            <dt>설비</dt><dd><RouterLink :to="`/machines/${run.machineId}`" class="link">{{ run.machineId }}</RouterLink></dd>
            <dt>제품</dt><dd><ProductLink :product-id="run.productId" class="link" /></dd>
            <dt>위치</dt><dd>{{ POSITION[run.position] }}</dd>
            <dt>구분</dt><dd>{{ MODE[run.mode] }} <RouterLink v-if="run.testSessionId" :to="`/machines/${run.machineId}/tests/${run.testSessionId}`" class="link num">#{{ run.testSessionId }}</RouterLink></dd>
            <dt>시작</dt><dd class="num">{{ fullTime(run.startedAt) }}</dd>
            <dt>종료</dt><dd class="num">{{ fullTime(run.endedAt) }}</dd>
            <dt>서버 수신</dt><dd class="num">{{ fullTime(run.receivedAt) }}</dd>
          </dl>
        </section>
        <RouterLink :to="{ path: '/runs', query: { machineId: run.machineId } }" class="btn wide">이 설비의 체결 이력</RouterLink>
        <RouterLink
          v-if="session.user.role === 'PRODUCTION'"
          :to="{ path: '/analysis', query: { machineId: run.machineId, position: run.position } }"
          class="btn wide"
        >
          AI 분석 요청
        </RouterLink>
      </div>
    </div>
  </ListState>
</template>

<style scoped>
.pad {
  margin: 0;
  padding: 20px 24px 8px;
}
.foot {
  padding: 12px 24px 20px;
}
.empty {
  padding: 8px 24px 28px;
}
</style>
