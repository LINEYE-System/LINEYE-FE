<script setup>
import { computed } from 'vue'
import { api } from '@/api'
import FilterSelect from '@/components/FilterSelect.vue'
import IncidentTable from '@/components/IncidentTable.vue'
import ListState from '@/components/ListState.vue'
import LiveStatus from '@/components/LiveStatus.vue'
import MachineFilter from '@/components/MachineFilter.vue'
import PageHeader from '@/components/PageHeader.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import PeriodPicker from '@/components/PeriodPicker.vue'
import { useOpenIncidents } from '@/composables/useOpenIncidents'
import { POLL, usePolling } from '@/composables/usePolling'
import { useQueryFilters } from '@/composables/useQueryFilters'
import { session } from '@/composables/useSession'
import { ALERT_TYPE, INCIDENT_STATUS, optionsOf } from '@/lib/labels'
import { toPeriod } from '@/lib/time'

const { state: openState, items: open, mine } = useOpenIncidents()
const { filters, setFilters, resetFilters, isFiltered } = useQueryFilters({
  from: '',
  to: '',
  machineId: '',
  type: '',
  status: '',
  mine: ''
})
const history = usePolling(
  () => {
    const { from, to, mine: onlyMine, ...rest } = filters.value
    return api.incidents({ ...rest, ...toPeriod(from, to), assigneeId: onlyMine ? session.user.id : '' })
  },
  { interval: POLL.list, source: filters }
)
const isProduction = session.user.role === 'PRODUCTION'
const summary = computed(() =>
  mine.value.length ? `${mine.value.length}건이 내 차례입니다. 파란 글씨가 지금 할 일입니다.` : '지금 내가 처리할 건은 없습니다.'
)
</script>

<template>
  <PageHeader title="이상 대응">
    <LiveStatus :state="openState" />
  </PageHeader>

  <div class="stack">
    <section class="card">
      <div class="card-head pad">
        <h2>진행 중</h2>
        <p v-if="openState.data" class="small sub">{{ summary }}</p>
      </div>
      <ListState :state="openState" :empty="!open.length" empty-text="진행 중인 대응 건이 없습니다">
        <IncidentTable :items="open" />
      </ListState>
    </section>

    <section>
      <h2 class="title">전체 이력</h2>
      <form class="filters" @submit.prevent>
        <PeriodPicker label="최근 경보 날짜" :from="filters.from" :to="filters.to" optional @change="setFilters" />
        <MachineFilter :model-value="filters.machineId" @update:model-value="setFilters({ machineId: $event })" />
        <FilterSelect label="경보 유형" :options="optionsOf(ALERT_TYPE)" :model-value="filters.type" @update:model-value="setFilters({ type: $event })" />
        <FilterSelect label="상태" :options="optionsOf(INCIDENT_STATUS)" :model-value="filters.status" @update:model-value="setFilters({ status: $event })" />
        <label v-if="isProduction" class="check">
          <input type="checkbox" :checked="Boolean(filters.mine)" @change="setFilters({ mine: $event.target.checked ? 1 : '' })" />내가 맡은 건만
        </label>
        <button v-if="isFiltered" class="btn quiet" type="button" @click="resetFilters">조건 지우기</button>
      </form>
      <div class="card">
        <ListState :state="history" :empty="!history.data?.items.length" empty-text="조건에 맞는 대응 건이 없습니다">
          <IncidentTable :items="history.data.items" />
          <PaginationBar :page="history.data" @change="setFilters({ page: $event })" />
        </ListState>
      </div>
    </section>
  </div>
</template>

<style scoped>
.pad {
  margin: 0;
  padding: 16px 24px 8px;
}
.title {
  margin: 16px 0 12px;
}
.check {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  font-size: 14px;
}
</style>
