<script setup>
import { computed, ref, watch } from 'vue'
import { api } from '@/api'
import ControlChart from '@/components/ControlChart.vue'
import FilterSelect from '@/components/FilterSelect.vue'
import ListState from '@/components/ListState.vue'
import MachineHeader from '@/components/MachineHeader.vue'
import PeriodPicker from '@/components/PeriodPicker.vue'
import ProductLink from '@/components/ProductLink.vue'
import RunLink from '@/components/RunLink.vue'
import ScrewMark from '@/components/ScrewMark.vue'
import SegmentedControl from '@/components/SegmentedControl.vue'
import StatusTag from '@/components/StatusTag.vue'
import { POLL, usePolling } from '@/composables/usePolling'
import { useQueryFilters } from '@/composables/useQueryFilters'
import { session } from '@/composables/useSession'
import { METRICS, count, fixed, measure } from '@/lib/format'
import { MODE, POSITION, SPC_STATUS, optionsOf } from '@/lib/labels'
import { verdict } from '@/lib/spc'
import { fullTime, toPeriod } from '@/lib/time'

const props = defineProps({ machineId: { type: String, required: true } })

const pairs = (map) => Object.entries(map).map(([value, label]) => ({ value, label }))
const LIMITS = ['50', '100', '200'].map((value) => ({ value, label: `최근 ${value}건` }))
const VIEWS = [
  { value: 'CHART', label: '그래프' },
  { value: 'TABLE', label: '표' }
]

const { filters, setFilters } = useQueryFilters({ position: 'L', metric: 'FINAL_TORQUE', mode: 'PRODUCTION', limit: '100', from: '', to: '' })
const state = usePolling(
  async () => {
    const { position, metric, mode, limit, from, to } = filters.value
    const data = await api.spc(props.machineId, { position, metric, mode, limit, ...toPeriod(from, to) })
    return { ...data, position, metric } // 조건을 바꾸는 동안에는 받아 둔 점의 조건으로 그린다
  },
  { interval: POLL.live, source: filters }
)
const view = ref('CHART')
const digits = computed(() => METRICS[state.data.metric].digits)
const out = computed(() => state.data.points.filter((point) => point.iSignal || point.mrSignal).length)
const rows = computed(() => state.data.points.map((point, i) => ({ ...point, order: i + 1 })).reverse())

// 점을 누르면 그 작업의 나머지 지표와 판정을 옆에서 같이 본다
const selected = ref(null)
watch(filters, () => (selected.value = null))
const detail = usePolling(async () => (selected.value ? api.run(selected.value) : null), { source: selected })
const values = computed(() =>
  Object.entries(METRICS).map(([key, { label, field }]) => {
    const { iSignal, mrSignal } = detail.data.evaluations.find((e) => e.metric === key) ?? {}
    return { key, label, value: detail.data.run[field], signal: mrSignal === 'ABNORMAL' ? mrSignal : iSignal }
  })
)
const runList = computed(() => {
  const { position, mode, from, to } = filters.value
  return { path: '/runs', query: { machineId: props.machineId, position, mode, from, to } }
})
</script>

<template>
  <MachineHeader :machine-id="machineId" tab="spc" :state="state" />

  <form class="filters" @submit.prevent>
    <div class="field">
      <span class="label">위치</span>
      <SegmentedControl :model-value="filters.position" label="위치" :options="pairs(POSITION)" @update:model-value="setFilters({ position: $event })" />
    </div>
    <div class="field">
      <span class="label">지표</span>
      <SegmentedControl :model-value="filters.metric" label="지표" :options="optionsOf(METRICS)" @update:model-value="setFilters({ metric: $event })" />
    </div>
    <FilterSelect label="작업 수" :options="LIMITS" all="" :model-value="filters.limit" @update:model-value="setFilters({ limit: $event })" />
    <FilterSelect label="작업 구분" :options="pairs(MODE)" all="" :model-value="filters.mode" @update:model-value="setFilters({ mode: $event })" />
    <PeriodPicker label="끝난 날짜" :from="filters.from" :to="filters.to" optional @change="setFilters" />
  </form>

  <ListState :state="state" :rows="10" :class="{ card: !state.data }">
    <div class="split">
      <section class="card card-pad">
        <div class="card-head">
          <h2>{{ POSITION[state.data.position] }} {{ METRICS[state.data.metric].label }}</h2>
          <SegmentedControl v-if="state.data.points.length" v-model="view" label="보기 방식" :options="VIEWS" />
        </div>
        <div v-if="!state.data.baseline" class="empty">
          <p>기준값이 없어 관리도를 그릴 수 없습니다</p>
          <p class="sub">정상 작업에서 구한 기준값이 등록되면 볼 수 있습니다. 측정값은 체결 이력에 있습니다.</p>
        </div>
        <div v-else-if="!state.data.points.length" class="empty">
          <p>조건에 맞는 작업이 없습니다</p>
          <p class="sub">지금 기준({{ state.data.baseline.version }})으로 평가한 작업만 나옵니다. 나머지 작업은 체결 이력에 있습니다.</p>
        </div>
        <ControlChart
          v-else-if="view === 'CHART'"
          :metric="state.data.metric"
          :baseline="state.data.baseline"
          :points="state.data.points"
          :selected="selected"
          @select="selected = $event"
        />
        <div v-else class="table-wrap scroll" tabindex="0" role="region" aria-label="작업별 측정값">
          <table class="table">
            <thead>
              <tr>
                <th scope="col" class="right">순서</th><th scope="col">작업</th><th scope="col" class="right">측정값</th>
                <th scope="col" class="right">직전 작업과의 차이</th><th scope="col">평가</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="point in rows" :key="point.runId">
                <td class="right">{{ point.order }}</td>
                <td><RunLink :run-id="point.runId" /></td>
                <td class="right nowrap">{{ measure(state.data.metric, point.value) }}</td>
                <td class="right nowrap">{{ measure(state.data.metric, point.mr) }}</td>
                <td :class="point.iSignal || point.mrSignal ? 'warn' : 'muted'">{{ verdict(point) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <div class="stack">
        <section v-if="state.data.baseline" class="card card-pad">
          <div class="card-head"><h2>{{ state.data.points.length ? '평가 결과' : '관리한계' }}</h2></div>
          <template v-if="state.data.points.length">
            <p class="figure" :class="{ warn: out }">{{ count(out) }}<small>건이 관리한계를 벗어남</small></p>
            <p class="small muted">작업 {{ count(state.data.points.length) }}건 중 {{ count(state.data.evaluatedCount) }}건 평가</p>
          </template>
          <dl class="facts limits">
            <dt>상한 (UCL)</dt><dd class="num">{{ fixed(state.data.baseline.ucl, digits) }}</dd>
            <dt>중심 (CL)</dt><dd class="num">{{ fixed(state.data.baseline.cl, digits) }}</dd>
            <dt>하한 (LCL)</dt><dd class="num">{{ fixed(state.data.baseline.lcl, digits) }}</dd>
            <dt>이동범위 상한</dt><dd class="num">{{ fixed(state.data.baseline.mrUcl, digits) }}</dd>
            <dt>기준 버전</dt><dd class="num">{{ state.data.baseline.version }}</dd>
          </dl>
          <p class="small muted">관리한계는 정상 작업에서 구한 범위입니다. 제품의 합격 규격이 아닙니다.</p>
        </section>

        <section v-if="state.data.points.length" class="card card-pad">
          <div class="card-head">
            <h2>선택한 작업</h2>
            <RouterLink v-if="selected" :to="`/runs/${selected}`" class="link small">체결 상세 보기</RouterLink>
          </div>
          <p v-if="!selected" class="sub">그래프에서 점을 누르면 그 작업의 세 지표를 같이 보여 줍니다.</p>
          <ListState v-else :state="detail" :rows="4">
            <p class="chosen">
              <ScrewMark :result="detail.data.run.result" />
              <ProductLink :product-id="detail.data.run.productId" class="link" />
              <span class="small muted num">{{ fullTime(detail.data.run.endedAt) }}</span>
            </p>
            <dl class="facts">
              <template v-for="{ key, label, value, signal } in values" :key="key">
                <dt>{{ label }}</dt>
                <dd class="value"><span class="num">{{ measure(key, value) }}</span><StatusTag v-if="signal" :of="SPC_STATUS" :value="signal" /></dd>
              </template>
            </dl>
          </ListState>
        </section>

        <RouterLink :to="runList" class="btn wide">같은 조건의 체결 이력</RouterLink>
        <RouterLink v-if="session.user.role === 'PRODUCTION'" :to="{ path: '/analysis', query: { machineId, position: filters.position } }" class="btn wide">AI 분석 요청</RouterLink>
      </div>
    </div>
  </ListState>
</template>

<style scoped>
.split {
  grid-template-columns: minmax(0, 1fr) 320px;
}
.figure {
  font-size: 24px;
  line-height: 32px;
  font-weight: 600;
}
.figure small {
  margin-left: 4px;
  color: var(--text-2);
  font-size: 14px;
  font-weight: 400;
}
.limits {
  margin: 16px 0;
}
.limits dd {
  text-align: right;
}
.scroll {
  max-height: 560px;
  overflow: auto;
}
.scroll th {
  position: sticky;
  top: 0;
  background: var(--surface);
}
.empty {
  display: grid;
  gap: 8px;
  padding: 64px 0;
  text-align: center;
}
.chosen {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 16px;
  margin-bottom: 12px;
}
.value {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
@media (max-width: 1300px) {
  .split {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
