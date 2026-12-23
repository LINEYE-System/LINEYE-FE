<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { api, fetchLinkedProducts } from '@/api'
import IncidentAside from '@/components/IncidentAside.vue'
import IncidentProducts from '@/components/IncidentProducts.vue'
import IncidentProgress from '@/components/IncidentProgress.vue'
import IncidentRecords from '@/components/IncidentRecords.vue'
import IncidentRuns from '@/components/IncidentRuns.vue'
import ListState from '@/components/ListState.vue'
import LiveStatus from '@/components/LiveStatus.vue'
import PageHeader from '@/components/PageHeader.vue'
import ProductLink from '@/components/ProductLink.vue'
import RunLink from '@/components/RunLink.vue'
import StatusTag from '@/components/StatusTag.vue'
import TabNav from '@/components/TabNav.vue'
import { POLL, usePolling } from '@/composables/usePolling'
import { useOpenIncidents } from '@/composables/useOpenIncidents'
import { metricNames } from '@/lib/format'
import { progress } from '@/lib/incident'
import { ALERT_TYPE, INCIDENT_STATUS, POSITION } from '@/lib/labels'
import { fullTime } from '@/lib/time'

const props = defineProps({ incidentId: { type: String, required: true } })
const route = useRoute()

const state = usePolling(
  async () => {
    const detail = await api.incident(props.incidentId)
    const { machineId } = detail.incident
    // 설비 상태나 시험 가동을 못 받아도 대응 건은 보여 준다
    const [linked, machine, tests] = await Promise.all([
      fetchLinkedProducts(props.incidentId, detail.relatedProductCount),
      api.machine(machineId).catch(() => state.data?.machine ?? null),
      api.testSessions(machineId, { alertId: props.incidentId, size: 100 }).then((page) => page.items).catch(() => state.data?.tests ?? null)
    ])
    return { ...detail, linked, machine, tests }
  },
  { interval: POLL.live }
)
const { state: openState } = useOpenIncidents()
function refresh() {
  state.reload({ quiet: true })
  openState.reload({ quiet: true })
}

const incident = computed(() => state.data?.incident)
const steps = computed(() =>
  progress({ ...state.data, heldCount: state.data.linked.filter((p) => p.status === 'HOLD').length })
)
const tab = computed(() => route.query.tab ?? 'alerts')
const tabs = computed(() => [
  { key: 'alerts', label: '경보', count: state.data.alerts.length },
  { key: 'products', label: '영향 제품', count: state.data.linked.length },
  { key: 'runs', label: '관련 작업' },
  {
    key: 'records',
    label: '조치와 판단',
    count: state.data.responses.length + state.data.analyses.length + state.data.productionDecisions.length + (state.data.tests?.length ?? 0)
  }
])
const runOf = (alert) => state.data.runs.find((run) => run.runId === alert.runId)
</script>

<template>
  <PageHeader :title="`대응 건 #${incidentId}`" :back="{ to: '/alerts', label: '이상 대응' }">
    <template #beside><StatusTag v-if="incident" :of="INCIDENT_STATUS" :value="incident.status" /></template>
    <LiveStatus :state="state" />
    <template v-if="incident" #meta>
      <span>설비 <RouterLink :to="`/machines/${incident.machineId}`" class="link num">{{ incident.machineId }}</RouterLink></span>
      <span>첫 경보 <span class="num">{{ fullTime(incident.firstAt) }}</span></span>
      <span>최근 경보 <span class="num">{{ fullTime(incident.lastAt) }}</span></span>
    </template>
  </PageHeader>

  <ListState :state="state" :rows="10">
    <div class="stack">
      <IncidentProgress :steps="steps" />
      <p v-if="incident.status === 'CLOSED'" class="note">
        {{ incident.closedByName }} 담당자가 <span class="num">{{ fullTime(incident.closedAt) }}</span>에 종료했습니다. {{ incident.closeReason }}
      </p>
      <div class="split">
        <div class="stack">
          <TabNav :tabs="tabs" :current="tab" label="대응 건 내용" />
          <section v-if="tab === 'alerts'" class="card">
            <div class="table-wrap">
              <table class="table">
                <thead>
                  <tr><th scope="col">발생 시각</th><th scope="col">유형</th><th scope="col">벗어난 지표</th><th scope="col">작업</th><th scope="col">위치</th><th scope="col">제품</th></tr>
                </thead>
                <tbody>
                  <tr v-for="alert in state.data.alerts.toReversed()" :key="alert.id">
                    <td class="nowrap num">{{ fullTime(alert.occurredAt) }}</td>
                    <td><StatusTag :of="ALERT_TYPE" :value="alert.type" /></td>
                    <td>{{ alert.metrics.length ? metricNames(alert.metrics) : '–' }}</td>
                    <td><RunLink :run-id="alert.runId" /></td>
                    <td>{{ POSITION[runOf(alert)?.position] }}</td>
                    <td class="nowrap"><ProductLink v-if="runOf(alert)" :product-id="runOf(alert).productId" class="link" /></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
          <IncidentProducts v-else-if="tab === 'products'" :detail="state.data" @changed="refresh" />
          <IncidentRuns v-else-if="tab === 'runs'" :incident-id="incidentId" />
          <IncidentRecords v-else :detail="state.data" />
        </div>
        <IncidentAside :detail="state.data" @changed="refresh" />
      </div>
    </div>
  </ListState>
</template>

<style scoped>
.split {
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 24px;
}
@media (max-width: 1100px) {
  .split {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
