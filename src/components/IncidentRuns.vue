<script setup>
import { reactive } from 'vue'
import { api } from '@/api'
import ListState from './ListState.vue'
import PaginationBar from './PaginationBar.vue'
import ProductLink from './ProductLink.vue'
import RunLink from './RunLink.vue'
import ScrewMark from './ScrewMark.vue'
import StatusTag from './StatusTag.vue'
import { usePolling } from '@/composables/usePolling'
import { POSITION, SPC_STATUS } from '@/lib/labels'
import { fullTime } from '@/lib/time'

const props = defineProps({ incidentId: { type: String, required: true } })
const query = reactive({ page: 0 })
const runs = usePolling(() => api.relatedRuns(props.incidentId, { page: query.page, size: 20 }), { source: query })
</script>

<template>
  <section class="card">
    <div class="intro">
      <h2>같은 기간의 체결 작업</h2>
      <p class="small sub">첫 경보 이후 이 설비가 한 정규 생산 작업입니다. 오래된 것부터 보여 줍니다.</p>
    </div>
    <ListState :state="runs" :empty="!runs.data?.items.length" empty-text="이 기간의 체결 작업이 없습니다">
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr><th scope="col">끝난 시각</th><th scope="col">작업</th><th scope="col">제품</th><th scope="col">위치</th><th scope="col">장비 판정</th><th scope="col">SPC</th></tr>
          </thead>
          <tbody>
            <tr v-for="run in runs.data.items" :key="run.runId">
              <td class="nowrap num">{{ fullTime(run.endedAt) }}</td>
              <td><RunLink :run-id="run.runId" /></td>
              <td class="nowrap"><ProductLink :product-id="run.productId" class="link" /></td>
              <td>{{ POSITION[run.position] }}</td>
              <td><ScrewMark :result="run.result" /></td>
              <td><StatusTag :of="SPC_STATUS" :value="run.spcStatus" /></td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar :page="runs.data" @change="query.page = $event" />
    </ListState>
  </section>
</template>

<style scoped>
.intro {
  padding: 20px 24px 8px;
}
</style>
