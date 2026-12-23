<script setup>
import { computed } from 'vue'
import { api } from '@/api'
import ListState from '@/components/ListState.vue'
import MachineHeader from '@/components/MachineHeader.vue'
import MachineState from '@/components/MachineState.vue'
import ProductLink from '@/components/ProductLink.vue'
import ScrewMark from '@/components/ScrewMark.vue'
import StageTrack from '@/components/StageTrack.vue'
import StatusTag from '@/components/StatusTag.vue'
import { useNow } from '@/composables/useNow'
import { useOpenIncidents } from '@/composables/useOpenIncidents'
import { POLL, usePolling } from '@/composables/usePolling'
import { session } from '@/composables/useSession'
import { count, measure, percent } from '@/lib/format'
import { isMyTurn, nextStep } from '@/lib/incident'
import { INCIDENT_STATUS, POSITION, SPC_STATUS } from '@/lib/labels'
import { isConnected } from '@/lib/machine'
import { ago, compactTime, fullTime, shortTime, today, toPeriod } from '@/lib/time'

const props = defineProps({ machineId: { type: String, required: true } })
const now = useNow()

const state = usePolling(() => api.machine(props.machineId), { interval: POLL.live })
const runs = usePolling(() => api.runs({ machineId: props.machineId, size: 10 }), { interval: POLL.live })
const stats = usePolling(() => api.statistics({ ...toPeriod(today(), today()), machineId: props.machineId }), { interval: POLL.list })
const { state: openState, items: open } = useOpenIncidents()

const connected = computed(() => isConnected(state.data, now.value))
const incident = computed(() => open.value.find((i) => i.machineId === props.machineId) ?? null)
const todayQuery = () => ({ machineId: props.machineId, from: today(), to: today() })
</script>

<template>
  <MachineHeader :machine-id="machineId" tab="" :state="state" :machine="state.data" />

  <ListState :state="state" :rows="10">
    <div class="split">
      <div class="stack">
        <section class="card card-pad">
          <div class="card-head">
            <h2 class="state"><MachineState :machine="state.data" /></h2>
            <p class="small muted">마지막 통신 <span class="num">{{ fullTime(state.data.lastSeenAt) }}</span></p>
          </div>
          <p v-if="connected" class="sub">
            <template v-if="state.data.reportedAt">설비가 <span class="num">{{ fullTime(state.data.reportedAt) }}</span>에 보고한 상태입니다.</template>
            <template v-else>설비가 아직 상태를 보고하지 않았습니다.</template>
          </p>
          <p v-else-if="state.data.lastSeenAt" class="note is-warn">
            {{ ago(state.data.lastSeenAt, now) }}부터 설비와 통신이 없습니다. 위 상태는 마지막으로 받은 값이라 지금과 다를 수 있습니다.
          </p>
          <p v-else class="note is-warn">설비와 통신한 기록이 없습니다. 위 상태는 서버에 저장된 값이라 실제와 다를 수 있습니다.</p>
          <StageTrack v-if="connected && state.data.currentStage" :stage="state.data.currentStage" class="stage" />
        </section>

        <section class="card">
          <div class="card-head pad">
            <h2>최근 체결</h2>
            <RouterLink :to="{ path: '/runs', query: { machineId } }" class="link small">체결 이력에서 보기</RouterLink>
          </div>
          <ListState :state="runs" :empty="!runs.data?.items.length" empty-text="아직 끝난 체결 작업이 없습니다">
            <div class="table-wrap">
              <table class="table">
                <thead>
                  <tr>
                    <th scope="col">끝난 시각</th><th scope="col">제품</th><th scope="col">위치</th><th scope="col">장비 판정</th>
                    <th scope="col" class="right">토크</th><th scope="col" class="right">회전각</th><th scope="col" class="right">체결 시간</th><th scope="col">SPC</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="run in runs.data.items" :key="run.runId">
                    <td class="nowrap num"><RouterLink :to="`/runs/${run.runId}`" class="link" :title="fullTime(run.endedAt)">{{ compactTime(run.endedAt) }}</RouterLink></td>
                    <td class="nowrap"><ProductLink :product-id="run.productId" class="link" /></td>
                    <td class="nowrap">{{ POSITION[run.position] }}</td>
                    <td><ScrewMark :result="run.result" /></td>
                    <td class="right nowrap">{{ measure('FINAL_TORQUE', run.finalTorqueNm) }}</td>
                    <td class="right nowrap">{{ measure('FINAL_ANGLE', run.finalAngleDeg) }}</td>
                    <td class="right nowrap">{{ measure('TOTAL_TIME', run.totalTimeSec) }}</td>
                    <td><StatusTag :of="SPC_STATUS" :value="run.spcStatus" /></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </ListState>
        </section>
      </div>

      <div class="stack">
        <section class="card">
          <h2 class="pad">진행 중인 대응</h2>
          <ListState :state="openState" :rows="2">
            <p v-if="!incident" class="empty sub">이 설비에 진행 중인 대응 건이 없습니다</p>
            <div v-else class="incident">
              <p class="row">
                <RouterLink :to="`/alerts/${incident.id}`" class="link num">대응 건 #{{ incident.id }}</RouterLink>
                <StatusTag :of="INCIDENT_STATUS" :value="incident.status" />
              </p>
              <p class="sub">
                다음 할 일은 <strong :class="{ mine: isMyTurn(incident, session.user) }">{{ nextStep(incident.status).label }}</strong>입니다.
              </p>
              <p class="small muted">경보 {{ incident.alertCount }}건, 최근 <span class="num">{{ shortTime(incident.lastAt) }}</span></p>
            </div>
          </ListState>
        </section>

        <section class="card">
          <h2 class="pad">오늘 생산</h2>
          <ListState :state="stats" :rows="4">
            <dl class="facts figures">
              <dt>체결 작업</dt>
              <dd class="num"><RouterLink :to="{ path: '/runs', query: todayQuery() }" class="link">{{ count(stats.data.runCounts.total) }}건</RouterLink></dd>
              <dt>NOK</dt>
              <dd class="num" :class="{ bad: stats.data.runCounts.nok }">{{ count(stats.data.runCounts.nok) }}건 ({{ percent(stats.data.runCounts.nokRate) }})</dd>
              <dt>SPC 이상</dt>
              <dd class="num" :class="{ warn: stats.data.spcCounts.abnormal }">{{ count(stats.data.spcCounts.abnormal) }}건 ({{ percent(stats.data.spcCounts.abnormalRate) }})</dd>
              <dt>제품</dt>
              <dd class="num"><RouterLink :to="{ path: '/products', query: todayQuery() }" class="link">{{ count(stats.data.productCounts.total) }}개</RouterLink></dd>
              <dt>보류 제품</dt>
              <dd class="num">{{ count(stats.data.productCounts.hold) }}개</dd>
            </dl>
          </ListState>
        </section>

        <section class="card card-pad links">
          <RouterLink v-if="session.user.role === 'PRODUCTION'" :to="{ path: '/analysis', query: { machineId } }" class="btn wide">AI 분석 요청</RouterLink>
          <RouterLink :to="{ path: '/statistics', query: { machineId } }" class="btn wide">이 설비의 통계</RouterLink>
        </section>
      </div>
    </div>
  </ListState>
</template>

<style scoped>
.split {
  grid-template-columns: minmax(0, 1fr) 320px;
}
.state {
  font-size: 20px;
  line-height: 28px;
}
.stage {
  margin-top: 16px;
}
.pad {
  margin: 0;
  padding: 20px 24px 8px;
}
.incident {
  display: grid;
  gap: 4px;
  padding: 4px 24px 20px;
}
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
strong {
  font-weight: 600;
}
.mine {
  color: var(--info);
}
.figures {
  padding: 4px 24px 24px;
}
.figures dd {
  text-align: right;
}
.links {
  display: grid;
  gap: 8px;
  padding-top: 24px;
}
.empty {
  padding: 16px 24px 32px;
}
@media (max-width: 1300px) {
  .split {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
