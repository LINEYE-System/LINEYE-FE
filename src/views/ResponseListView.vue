<script setup>
import { api } from '@/api'
import FilterSelect from '@/components/FilterSelect.vue'
import ListState from '@/components/ListState.vue'
import LiveStatus from '@/components/LiveStatus.vue'
import MachineFilter from '@/components/MachineFilter.vue'
import PageHeader from '@/components/PageHeader.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import PeriodPicker from '@/components/PeriodPicker.vue'
import StatusTag from '@/components/StatusTag.vue'
import { POLL, usePolling } from '@/composables/usePolling'
import { useQueryFilters } from '@/composables/useQueryFilters'
import { session } from '@/composables/useSession'
import { RESPONSE_STATUS, optionsOf } from '@/lib/labels'
import { shortTime, toPeriod } from '@/lib/time'

const isQuality = session.user.role === 'QUALITY'
const { filters, setFilters, resetFilters, isFiltered } = useQueryFilters({
  from: '',
  to: '',
  machineId: '',
  status: '',
  q: '',
  mine: ''
})
const records = usePolling(
  () => {
    const { from, to, mine, ...rest } = filters.value
    return api.responses({ ...rest, ...toPeriod(from, to), authorId: mine ? session.user.id : '' })
  },
  { interval: POLL.list, source: filters }
)
/** 품질 담당자는 검토 대기 기록을 바로 검토 화면으로 연다 */
const linkTo = (record) => (isQuality && record.status === 'SUBMITTED' ? `/reviews/${record.id}` : `/responses/${record.id}`)
</script>

<template>
  <PageHeader title="조치 기록"><LiveStatus :state="records" /></PageHeader>
  <form class="filters" @submit.prevent>
    <PeriodPicker label="작성 날짜" :from="filters.from" :to="filters.to" optional @change="setFilters" />
    <MachineFilter :model-value="filters.machineId" @update:model-value="setFilters({ machineId: $event })" />
    <FilterSelect label="상태" :options="optionsOf(RESPONSE_STATUS)" :model-value="filters.status" @update:model-value="setFilters({ status: $event })" />
    <label class="field">
      <span class="label">제목</span>
      <input class="input" type="search" :value="filters.q" @change="setFilters({ q: $event.target.value.trim() })" />
    </label>
    <label v-if="!isQuality" class="check">
      <input type="checkbox" :checked="Boolean(filters.mine)" @change="setFilters({ mine: $event.target.checked ? 1 : '' })" />내가 쓴 기록만
    </label>
    <button v-if="isFiltered" class="btn quiet" type="button" @click="resetFilters">조건 지우기</button>
  </form>
  <div class="card">
    <ListState :state="records" :empty="!records.data?.items.length" empty-text="조건에 맞는 조치 기록이 없습니다" :rows="8">
      <template #empty>
        <p v-if="!isQuality" class="small muted">조치 기록은 내가 접수한 대응 건 화면에서 작성합니다.</p>
      </template>
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th scope="col">제목</th><th scope="col">상태</th><th scope="col">대응 건</th><th scope="col">설비</th>
              <th scope="col">작성자</th><th scope="col">작성</th><th scope="col">마지막 변경</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in records.data.items" :key="record.id" class="row-link">
              <td class="text"><RouterLink :to="linkTo(record)" class="cover">{{ record.title }}</RouterLink></td>
              <td>
                <StatusTag :of="RESPONSE_STATUS" :value="record.status" />
              </td>
              <td><RouterLink :to="`/alerts/${record.alertId}`" class="link num above">#{{ record.alertId }}</RouterLink></td>
              <td>{{ record.machineId }}</td>
              <td class="nowrap">{{ record.authorName }}</td>
              <td class="nowrap num">{{ shortTime(record.createdAt) }}</td>
              <td class="nowrap num">{{ shortTime(record.updatedAt) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar :page="records.data" @change="setFilters({ page: $event })" />
    </ListState>
  </div>
</template>

<style scoped>
.check {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  font-size: 14px;
}
</style>
