<script setup>
import { computed } from 'vue'
import { api } from '@/api'
import FilterSelect from '@/components/FilterSelect.vue'
import ListState from '@/components/ListState.vue'
import MachineHeader from '@/components/MachineHeader.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import StatusTag from '@/components/StatusTag.vue'
import { POLL, usePolling } from '@/composables/usePolling'
import { useQueryFilters } from '@/composables/useQueryFilters'
import { TEST_STATUS } from '@/lib/labels'
import { fullTime, shortTime } from '@/lib/time'

const props = defineProps({ machineId: { type: String, required: true } })
const { filters, setFilters } = useQueryFilters({ alertId: '' })
const tests = usePolling(() => api.testSessions(props.machineId, filters.value), { interval: POLL.live, source: filters })
const incidents = usePolling(() => api.incidents({ machineId: props.machineId, size: 100 }))
const incidentOptions = computed(() =>
  (incidents.data?.items ?? []).map(({ id, lastAt }) => ({ value: id, label: `#${id} (${shortTime(lastAt)})` }))
)
</script>

<template>
  <MachineHeader :machine-id="machineId" tab="tests" :state="tests" />
  <form class="filters" @submit.prevent>
    <FilterSelect label="대응 건" :options="incidentOptions" :model-value="filters.alertId" @update:model-value="setFilters({ alertId: $event })" />
  </form>
  <div class="card">
    <ListState :state="tests" :empty="!tests.data?.items.length" empty-text="시험 가동 기록이 없습니다">
      <template #empty><p class="small muted">조치 보고가 승인되면 품질관리 담당자가 제어 화면에서 시험 가동을 요청합니다.</p></template>
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th scope="col">시험</th><th scope="col">상태</th><th scope="col">대응 건</th><th scope="col" class="right">완료</th>
              <th scope="col" class="right">OK</th><th scope="col" class="right">SPC 이상</th><th scope="col" class="right">미평가</th>
              <th scope="col">시작</th><th scope="col">종료</th><th scope="col">재가동 근거</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="test in tests.data.items" :key="test.id" class="row-link">
              <td><RouterLink :to="`/machines/${machineId}/tests/${test.id}`" class="cover num">#{{ test.id }}</RouterLink></td>
              <td><StatusTag :of="TEST_STATUS" :value="test.status" /></td>
              <td><RouterLink :to="`/alerts/${test.alertId}`" class="link num above">#{{ test.alertId }}</RouterLink></td>
              <td class="right nowrap">{{ test.completedCount }} / {{ test.targetCount }}</td>
              <td class="right">{{ test.okCount }}</td>
              <td class="right" :class="{ warn: test.spcAbnormalCount }">{{ test.spcAbnormalCount }}</td>
              <td class="right">{{ test.unevaluatedCount }}</td>
              <td class="nowrap num" :title="fullTime(test.startedAt)">{{ shortTime(test.startedAt) }}</td>
              <td class="nowrap num" :title="fullTime(test.endedAt)">{{ shortTime(test.endedAt) }}</td>
              <td>{{ test.eligibleForResume ? '사용 가능' : '–' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar :page="tests.data" @change="setFilters({ page: $event })" />
    </ListState>
  </div>
</template>
