<script setup>
import { computed, ref } from 'vue'
import { api } from '@/api'
import HourlyTable from '@/components/HourlyTable.vue'
import IncidentTable from '@/components/IncidentTable.vue'
import LinePanel from '@/components/LinePanel.vue'
import ListState from '@/components/ListState.vue'
import LiveStatus from '@/components/LiveStatus.vue'
import PageHeader from '@/components/PageHeader.vue'
import ProductLink from '@/components/ProductLink.vue'
import SegmentedControl from '@/components/SegmentedControl.vue'
import StatusTag from '@/components/StatusTag.vue'
import { useMachines, useOnlineIds } from '@/composables/useMachines'
import { useNow } from '@/composables/useNow'
import { useOpenIncidents } from '@/composables/useOpenIncidents'
import { POLL, usePolling } from '@/composables/usePolling'
import { session } from '@/composables/useSession'
import { count, percent } from '@/lib/format'
import { RESPONSE_STATUS } from '@/lib/labels'
import { addDays, dayTitle, shortTime, today, toPeriod } from '@/lib/time'

const RANGES = [
  { value: 'TODAY', label: '오늘' },
  { value: 'WEEK', label: '최근 7일' }
]
const range = ref('TODAY')
const isQuality = session.user.role === 'QUALITY'
const now = useNow()
const date = computed(() => today(now.value)) // 화면을 켜 둔 채 자정이 지나면 새 날짜로 다시 집계한다
const period = computed(() => ({ from: range.value === 'TODAY' ? date.value : addDays(date.value, -6), to: date.value }))

// 대시보드 전용 API(A01)는 아직 없다. 통계, 제품, 조치 기록, 설비 목록, 대응 건 API로 구성한다
const state = usePolling(
  async () => {
    const [stats, held, records] = await Promise.all([
      api.statistics({ ...toPeriod(period.value.from, period.value.to), bucket: range.value === 'TODAY' ? 'HOUR' : 'DAY' }),
      api.products({ status: 'HOLD', size: 5 }),
      isQuality ? null : api.responses({ authorId: session.user.id, size: 5 })
    ])
    return { stats, held, records }
  },
  { interval: POLL.list, source: period }
)
const { machines, state: machineState } = useMachines({ interval: POLL.live })
const online = useOnlineIds()
const { state: openState, items: open } = useOpenIncidents()

const heldList = { path: '/products', query: { status: 'HOLD', from: '', to: '' } }
const kpis = computed(() => {
  const { stats, held } = state.data
  const { runCounts: runs, spcCounts: spc } = stats
  const connected = machines.value.filter((m) => online.value.includes(m.id))
  const inState = (reportedState) => connected.filter((m) => m.reportedState === reportedState).length
  const testing = inState('TEST_RUNNING')
  const unclaimed = open.value.filter((i) => i.status === 'NEW').length
  const runList = (query) => ({ path: '/runs', query: { ...period.value, ...query } })
  return [
    {
      label: '가동 설비',
      value: machines.value.length ? inState('RUNNING') : '–',
      unit: machines.value.length ? `/ ${machines.value.length}대` : '',
      note: machines.value.length
        ? `${testing ? `시험 가동 ${testing}, ` : ''}이상 정지 ${inState('FAULT_STOPPED')}, 연결 끊김 ${machines.value.length - connected.length}`
        : '설비 상태를 받기 전'
    },
    { label: '체결 작업', value: count(runs.total), unit: '건', note: `OK ${count(runs.ok)}건`, to: runList() },
    {
      label: 'NOK율',
      value: percent(runs.nokRate),
      tone: runs.nok ? 'bad' : '',
      note: runs.total ? `NOK ${count(runs.nok)} / ${count(runs.total)}건` : '집계할 작업 없음',
      to: runList({ result: 'NOK' })
    },
    {
      label: 'SPC 이상',
      value: count(spc.abnormal),
      unit: '건',
      tone: spc.abnormal ? 'warn' : '',
      note: `미평가 ${count(spc.notEvaluated)}건`,
      to: runList({ spcStatus: 'ABNORMAL' })
    },
    {
      label: '진행 중인 대응',
      value: openState.data ? count(open.value.length) : '–',
      unit: '건',
      note: unclaimed ? `미접수 ${unclaimed}건` : '미접수 없음',
      to: '/alerts'
    },
    { label: '보류 제품', value: count(held.total), unit: '개', note: '검사와 판단 대기', to: heldList }
  ]
})
</script>

<template>
  <PageHeader title="대시보드">
    <template #beside><span class="sub">{{ dayTitle(date) }}</span></template>
    <LiveStatus :state="state" />
    <SegmentedControl v-model="range" label="집계 기간" :options="RANGES" />
  </PageHeader>

  <ListState :state="state" :rows="12">
    <div class="stack">
      <ul class="card kpis">
        <li v-for="kpi in kpis" :key="kpi.label">
          <component :is="kpi.to ? 'RouterLink' : 'div'" :to="kpi.to" class="kpi">
            <span class="small sub">{{ kpi.label }}</span>
            <span class="figure" :class="kpi.tone">{{ kpi.value }}<small v-if="kpi.unit">{{ kpi.unit }}</small></span>
            <span class="small muted">{{ kpi.note }}</span>
          </component>
        </li>
      </ul>

      <LinePanel v-if="machines.length" :machines="machines" :incidents="open" />
      <section v-else class="card"><ListState :state="machineState" :rows="6" /></section>

      <div class="split even">
        <section class="card">
          <div class="card-head pad">
            <h2>진행 중인 대응</h2>
            <RouterLink to="/alerts" class="link small">전체 보기</RouterLink>
          </div>
          <ListState :state="openState" :empty="!open.length" empty-text="진행 중인 대응 건이 없습니다">
            <IncidentTable :items="open" />
          </ListState>
        </section>

        <section v-if="isQuality" class="card">
          <div class="card-head pad">
            <h2>최근 보류 제품</h2>
            <RouterLink :to="heldList" class="link small">{{ count(state.data.held.total) }}개 모두 보기</RouterLink>
          </div>
          <ul v-if="state.data.held.total" class="list">
            <li v-for="product in state.data.held.items" :key="product.id">
              <ProductLink :product-id="product.id" class="strong" />
              <span class="small muted">{{ product.machineId }}</span>
              <p class="small sub">{{ product.holdReason }}</p>
            </li>
          </ul>
          <p v-else class="empty sub">보류 중인 제품이 없습니다</p>
        </section>

        <section v-else class="card">
          <div class="card-head pad">
            <h2>내 조치 기록</h2>
            <RouterLink :to="{ path: '/responses', query: { mine: 1 } }" class="link small">전체 보기</RouterLink>
          </div>
          <ul v-if="state.data.records.total" class="list">
            <li v-for="record in state.data.records.items" :key="record.id">
              <RouterLink :to="`/responses/${record.id}`" class="strong">{{ record.title }}</RouterLink>
              <p class="small sub row">
                <StatusTag :of="RESPONSE_STATUS" :value="record.status" />
                <span class="num">{{ record.machineId }}, {{ shortTime(record.updatedAt) }}</span>
              </p>
            </li>
          </ul>
          <p v-else class="empty sub">작성한 조치 기록이 없습니다</p>
        </section>
      </div>

      <section class="card card-pad">
        <div class="card-head"><h2>{{ range === 'TODAY' ? '시간대별 체결' : '날짜별 체결' }}</h2></div>
        <HourlyTable v-if="state.data.stats.runCounts.total" :series="state.data.stats.series" :bucket="state.data.stats.bucket" />
        <div v-else class="empty sub">
          <p>{{ range === 'TODAY' ? '오늘 끝난 체결 작업이 아직 없습니다' : '최근 7일 동안 끝난 체결 작업이 없습니다' }}</p>
          <button v-if="range === 'TODAY'" class="btn small" type="button" @click="range = 'WEEK'">최근 7일 보기</button>
        </div>
      </section>
    </div>
  </ListState>
</template>

<style scoped>
.kpis {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  overflow: hidden;
}
.kpis li + li {
  border-left: 1px solid var(--hairline);
}
.even {
  grid-template-columns: minmax(0, 1fr) 304px;
  align-items: stretch;
}
.kpi {
  display: grid;
  align-content: start;
  gap: 4px;
  height: 100%;
  padding: 16px 20px;
}
a.kpi {
  transition: background-color var(--fast) var(--ease);
}
a.kpi:hover {
  background: var(--hover);
}
.kpi:focus-visible {
  outline-offset: -2px;
}
.figure {
  font-size: 28px;
  line-height: 36px;
  font-weight: 600;
}
.figure small {
  margin-left: 4px;
  line-height: 1;
  color: var(--text-2);
  font-size: 15px;
  font-weight: 400;
}
.pad {
  margin: 0;
  padding: 16px 24px 8px;
}
/* 줄 전체가 눌리도록 링크를 줄 크기로 넓힌다 */
.list li {
  position: relative;
  padding: 10px 24px;
  border-top: 1px solid var(--hairline);
  font-size: 14px;
  line-height: 20px;
  transition: background-color var(--fast) var(--ease);
}
.list li:first-child {
  border-top: 0;
}
.list li:hover {
  background: var(--hover);
}
.list a::after {
  content: '';
  position: absolute;
  inset: 0;
}
.list p {
  margin-top: 4px;
}
.row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.strong {
  margin-right: 6px;
  font-weight: 500;
}
.empty {
  display: grid;
  justify-items: center;
  gap: 12px;
  padding: 32px 24px 40px;
}
/* 대응 표의 마지막 칸까지 들어가지 않는 폭이면 위아래로 놓는다 */
@media (max-width: 1365px) {
  .even {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 1100px) {
  .kpis {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .kpis li:nth-child(4) {
    border-left: 0;
  }
  .kpis li:nth-child(n + 4) {
    border-top: 1px solid var(--hairline);
  }
}
@media (max-width: 560px) {
  .kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .kpis li:nth-child(odd) {
    border-left: 0;
  }
  .kpis li:nth-child(even) {
    border-left: 1px solid var(--hairline);
  }
  .kpis li:nth-child(n + 3) {
    border-top: 1px solid var(--hairline);
  }
  .kpi {
    padding: 12px 16px;
  }
  .figure {
    font-size: 24px;
    line-height: 32px;
  }
}
</style>
