<script setup>
import { api } from '@/api'
import FilterSelect from '@/components/FilterSelect.vue'
import ListState from '@/components/ListState.vue'
import LiveStatus from '@/components/LiveStatus.vue'
import MachineFilter from '@/components/MachineFilter.vue'
import PageHeader from '@/components/PageHeader.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import PeriodPicker from '@/components/PeriodPicker.vue'
import ProductLink from '@/components/ProductLink.vue'
import RunLink from '@/components/RunLink.vue'
import ScrewMark from '@/components/ScrewMark.vue'
import SegmentedControl from '@/components/SegmentedControl.vue'
import StatusTag from '@/components/StatusTag.vue'
import { POLL, usePolling } from '@/composables/usePolling'
import { useQueryFilters } from '@/composables/useQueryFilters'
import { measure } from '@/lib/format'
import { MODE, POSITION, SPC_STATUS, optionsOf } from '@/lib/labels'
import { addDays, fullTime, today, toPeriod } from '@/lib/time'

const pairs = (map) => Object.entries(map).map(([value, label]) => ({ value, label }))
const RESULTS = { OK: 'OK', NOK: 'NOK' }

const { filters, setFilters, resetFilters, isFiltered } = useQueryFilters({
  mode: 'PRODUCTION',
  from: addDays(today(), -6),
  to: today(),
  machineId: '',
  position: '',
  result: '',
  spcStatus: '',
  productId: '',
  runId: ''
})
const runs = usePolling(
  () => {
    const { from, to, ...rest } = filters.value
    return api.runs({ ...rest, ...toPeriod(from, to) })
  },
  { interval: POLL.list, source: filters }
)
</script>

<template>
  <PageHeader title="체결 이력">
    <LiveStatus :state="runs" />
    <SegmentedControl :model-value="filters.mode" label="작업 구분" :options="pairs(MODE)" @update:model-value="setFilters({ mode: $event })" />
  </PageHeader>
  <form class="filters" @submit.prevent>
    <PeriodPicker label="끝난 날짜" :from="filters.from" :to="filters.to" optional @change="setFilters" />
    <MachineFilter :model-value="filters.machineId" @update:model-value="setFilters({ machineId: $event })" />
    <FilterSelect label="위치" :options="pairs(POSITION)" :model-value="filters.position" @update:model-value="setFilters({ position: $event })" />
    <FilterSelect label="장비 판정" :options="pairs(RESULTS)" :model-value="filters.result" @update:model-value="setFilters({ result: $event })" />
    <FilterSelect label="SPC" :options="optionsOf(SPC_STATUS)" :model-value="filters.spcStatus" @update:model-value="setFilters({ spcStatus: $event })" />
    <label class="field">
      <span class="label">제품 ID</span>
      <input class="input" type="search" maxlength="80" :value="filters.productId" placeholder="번호 전체를 입력" @change="setFilters({ productId: $event.target.value.trim() })" />
    </label>
    <label class="field">
      <span class="label">작업 ID</span>
      <input class="input" type="search" maxlength="36" :value="filters.runId" placeholder="번호 전체를 입력" @change="setFilters({ runId: $event.target.value.trim() })" />
    </label>
    <button v-if="isFiltered" class="btn quiet" type="button" @click="resetFilters">조건 지우기</button>
  </form>
  <div class="card">
    <ListState :state="runs" :empty="!runs.data?.items.length" empty-text="조건에 맞는 체결 작업이 없습니다" :rows="10">
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th scope="col">끝난 시각</th><th scope="col">작업</th><th scope="col">제품</th><th scope="col">설비</th><th scope="col">위치</th>
              <th scope="col">장비 판정</th><th scope="col" class="right">최종 토크</th><th scope="col" class="right">최종 회전각</th>
              <th scope="col" class="right">전체 체결 시간</th><th scope="col">SPC</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="run in runs.data.items" :key="run.runId">
              <td class="nowrap num">{{ fullTime(run.endedAt) }}</td>
              <td><RunLink :run-id="run.runId" :mode="run.mode" /></td>
              <td class="nowrap"><ProductLink :product-id="run.productId" class="link" /></td>
              <td>{{ run.machineId }}</td>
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
      <PaginationBar :page="runs.data" @change="setFilters({ page: $event })" />
    </ListState>
  </div>
</template>
