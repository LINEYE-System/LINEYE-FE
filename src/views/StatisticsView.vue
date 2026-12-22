<script setup>
import { computed, ref } from 'vue'
import { api } from '@/api'
import ListState from '@/components/ListState.vue'
import MachineFilter from '@/components/MachineFilter.vue'
import PageHeader from '@/components/PageHeader.vue'
import PeriodPicker from '@/components/PeriodPicker.vue'
import SegmentedControl from '@/components/SegmentedControl.vue'
import TrendPanels from '@/components/TrendPanels.vue'
import { usePolling } from '@/composables/usePolling'
import { useQueryFilters } from '@/composables/useQueryFilters'
import { count, percent } from '@/lib/format'
import { PRODUCT_STATUS } from '@/lib/labels'
import { addDays, dayCount, dayLabel, hourLabel, today, toPeriod } from '@/lib/time'

const HOURLY_DAYS = 7 // 서버가 시간 단위로 조회해 주는 최대 기간
const BUCKETS = [
  { value: 'DAY', label: '날짜별' },
  { value: 'HOUR', label: '시간별' }
]
const VIEWS = [
  { value: 'CHART', label: '그래프' },
  { value: 'TABLE', label: '표' }
]
const { filters, setFilters } = useQueryFilters({ from: addDays(today(), -6), to: today(), machineId: '', bucket: 'DAY' })
const stats = usePolling(
  () => {
    const { from, to, machineId, bucket } = filters.value
    return api.statistics({ ...toPeriod(from, to), machineId, bucket })
  },
  { source: filters }
)
/** 기간이 길어지면 시간별 조회가 거절되므로 날짜별로 바꿔 준다 */
const tooLong = ({ from, to }) => dayCount(from, to) > HOURLY_DAYS
const changePeriod = (period) => setFilters({ ...period, ...(tooLong(period) && { bucket: 'DAY' }) })

/** 이 화면과 같은 기간, 설비의 목록 */
const listQuery = (more) => {
  const { from, to, machineId } = filters.value
  return { from, to, ...(machineId && { machineId }), ...more }
}

const view = ref('CHART')
const products = computed(() => {
  const { waiting, ready, hold, approved, scrapped } = stats.data.productCounts
  return [
    { key: 'APPROVED', value: approved },
    { key: 'READY', value: ready },
    { key: 'WAITING', value: waiting },
    { key: 'HOLD', value: hold },
    { key: 'SCRAPPED', value: scrapped }
  ].map((item) => ({ ...item, ...PRODUCT_STATUS[item.key] }))
})
const rowLabel = (start) => (stats.data.bucket === 'DAY' ? dayLabel(start) : `${dayLabel(start)} ${hourLabel(start)}`)
</script>

<template>
  <PageHeader title="품질 통계" />
  <form class="filters" @submit.prevent>
    <PeriodPicker label="기간" :from="filters.from" :to="filters.to" @change="changePeriod" />
    <MachineFilter :model-value="filters.machineId" @update:model-value="setFilters({ machineId: $event })" />
    <div class="field">
      <span class="label">묶는 단위</span>
      <SegmentedControl :model-value="filters.bucket" label="묶는 단위" :options="tooLong(filters) ? [BUCKETS[0]] : BUCKETS" @update:model-value="setFilters({ bucket: $event })" />
    </div>
  </form>

  <ListState :state="stats" :rows="12">
    <div class="stack">
      <section class="card summary">
        <div>
          <h2>장비 판정</h2>
          <p class="figure" :class="{ bad: stats.data.runCounts.nok }">{{ percent(stats.data.runCounts.nokRate) }}<small>NOK율</small></p>
          <p class="small muted">
            <RouterLink :to="{ path: '/runs', query: listQuery({ result: 'NOK' }) }" class="link">NOK {{ count(stats.data.runCounts.nok) }}건</RouterLink> /
            <RouterLink :to="{ path: '/runs', query: listQuery() }" class="link">체결 작업 {{ count(stats.data.runCounts.total) }}건</RouterLink>
          </p>
        </div>
        <div>
          <h2>SPC 평가</h2>
          <p class="figure" :class="{ warn: stats.data.spcCounts.abnormal }">{{ percent(stats.data.spcCounts.abnormalRate) }}<small>이상률</small></p>
          <p class="small muted">
            <RouterLink :to="{ path: '/runs', query: listQuery({ spcStatus: 'ABNORMAL' }) }" class="link">이상 {{ count(stats.data.spcCounts.abnormal) }}건</RouterLink> / 평가한 {{ count(stats.data.spcCounts.normal + stats.data.spcCounts.abnormal) }}건
            <template v-if="stats.data.spcCounts.notEvaluated">(미평가 {{ count(stats.data.spcCounts.notEvaluated) }}건 제외)</template>
          </p>
        </div>
        <div>
          <h2>제품 판단</h2>
          <p class="figure">{{ percent(stats.data.productCounts.scrapRate) }}<small>폐기율</small></p>
          <p class="small muted">폐기 {{ count(stats.data.productCounts.scrapped) }}개 / 판단을 마친 {{ count(stats.data.productCounts.decided) }}개</p>
        </div>
        <div>
          <h2>경보</h2>
          <p class="figure">{{ count(stats.data.alerts.total) }}<small>건</small></p>
          <p class="small muted">NOK {{ count(stats.data.alerts.nok) }}, SPC 이상 {{ count(stats.data.alerts.spc) }}, 미평가 {{ count(stats.data.alerts.notEvaluated) }}</p>
        </div>
      </section>

      <section class="card card-pad">
        <div class="card-head">
          <h2>{{ stats.data.bucket === 'DAY' ? '날짜별 추이' : '시간별 추이' }}</h2>
          <SegmentedControl v-model="view" label="보기 방식" :options="VIEWS" />
        </div>
        <TrendPanels v-if="view === 'CHART'" :series="stats.data.series" :bucket="stats.data.bucket" />
        <div v-else class="table-wrap scroll" tabindex="0" role="region" aria-label="추이 표">
          <table class="table">
            <thead>
              <tr>
                <th scope="col">{{ stats.data.bucket === 'DAY' ? '날짜' : '시각' }}</th><th scope="col" class="right">체결 작업</th><th scope="col" class="right">NOK</th>
                <th scope="col" class="right">NOK율</th><th scope="col" class="right">SPC 이상</th><th scope="col" class="right">경보</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="point in stats.data.series" :key="point.start">
                <td class="nowrap num">{{ rowLabel(point.start) }}</td>
                <td class="right">{{ count(point.runTotal) }}</td>
                <td class="right">{{ count(point.runNok) }}</td>
                <td class="right">{{ percent(point.nokRate) }}</td>
                <td class="right">{{ count(point.spcAbnormal) }}</td>
                <td class="right">{{ count(point.alertTotal) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="card card-pad">
        <div class="card-head">
          <h2>제품 상태</h2>
          <p class="small muted">이 기간에 만든 {{ count(stats.data.productCounts.total) }}개의 현재 상태</p>
        </div>
        <div v-if="stats.data.productCounts.total" class="share" aria-hidden="true">
          <span v-for="item in products.filter((p) => p.value)" :key="item.key" :class="item.key" :style="{ flexGrow: item.value }" />
        </div>
        <ul class="legend">
          <li v-for="item in products" :key="item.key">
            <RouterLink :to="{ path: '/products', query: listQuery({ status: item.key }) }">
              <span class="chip" :class="item.key" aria-hidden="true" />
              <span class="sub">{{ item.label }}</span>
              <strong class="num">{{ count(item.value) }}</strong>
            </RouterLink>
          </li>
        </ul>
      </section>
      <p class="small muted">정규 생산만 집계합니다. 시험 가동은 넣지 않습니다.</p>
    </div>
  </ListState>
</template>

<style scoped>
.summary {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
.summary > div {
  padding: 20px 24px;
}
.summary > div + div {
  border-left: 1px solid var(--hairline);
}
.summary h2 {
  color: var(--text-2);
  font-size: 14px;
  line-height: 20px;
  font-weight: 500;
}
.figure {
  margin: 4px 0;
  font-size: 28px;
  line-height: 36px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.figure small {
  margin-left: 8px;
  color: var(--text-2);
  font-size: 14px;
  font-weight: 400;
}
.scroll {
  max-height: 520px;
  overflow: auto;
}
.scroll th {
  position: sticky;
  top: 0;
  background: var(--surface);
}
.share {
  display: flex;
  gap: 2px;
  height: 20px;
  margin-bottom: 16px;
}
.share span {
  min-width: 4px;
  border-radius: 2px;
}
.legend {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
  margin: 0 -8px; /* 링크 안쪽 여백만큼 당겨 색 표시를 막대와 맞춘다 */
}
.legend a {
  display: grid;
  grid-template-columns: 12px 1fr;
  align-items: center;
  gap: 0 8px;
  padding: 8px;
  border-radius: var(--radius);
  font-size: 14px;
  line-height: 20px;
}
.legend a:hover {
  background: var(--hover);
}
.legend strong {
  grid-column: 2;
  font-size: 17px;
  line-height: 24px;
  font-weight: 600;
}
.chip {
  width: 12px;
  height: 12px;
  border-radius: 2px;
}
.APPROVED {
  background: #777777;
}
.READY {
  background: var(--chart-bar);
}
.WAITING {
  background: var(--rail);
}
.HOLD {
  background: var(--chart-warn);
}
.SCRAPPED {
  background: var(--chart-bad);
}
@media (max-width: 1100px) {
  .summary {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .summary > div:nth-child(3) {
    border-left: 0;
  }
  .summary > div:nth-child(n + 3) {
    border-top: 1px solid var(--hairline);
  }
}
@media (max-width: 640px) {
  .summary {
    grid-template-columns: minmax(0, 1fr);
  }
  .summary > div + div {
    border-top: 1px solid var(--hairline);
    border-left: 0;
  }
  .legend {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
