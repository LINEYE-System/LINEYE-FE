<script setup>
import StatusTag from './StatusTag.vue'
import { COMMAND, COMMAND_STATUS, MACHINE_STATE } from '@/lib/labels'
import { clock, fullTime } from '@/lib/time'

defineProps({ history: { type: Array, required: true } })
</script>

<template>
  <section class="card">
    <h2 class="pad">이 탭에서 보낸 명령</h2>
    <div v-if="history.length" class="table-wrap">
      <table class="table">
        <thead><tr><th scope="col">요청 시각</th><th scope="col">명령</th><th scope="col">결과</th><th scope="col">설비 응답</th><th scope="col">요청 사유</th></tr></thead>
        <tbody>
          <tr v-for="entry in history" :key="entry.requestedAt">
            <td class="nowrap num">{{ fullTime(entry.requestedAt) }}</td>
            <td class="nowrap">
              {{ COMMAND[entry.command].label }}
              <RouterLink v-if="entry.testSessionId" :to="`/machines/${entry.machineId}/tests/${entry.testSessionId}`" class="link num">#{{ entry.testSessionId }}</RouterLink>
            </td>
            <td>
              <StatusTag :of="COMMAND_STATUS" :value="entry.status" />
              <p v-if="entry.failureReason" class="small sub">{{ entry.failureReason }}</p>
            </td>
            <td class="nowrap">
              <template v-if="entry.ackAt"><span class="num">{{ clock(entry.ackAt) }}</span>, {{ MACHINE_STATE[entry.reportedState].label }}</template>
              <span v-else class="muted">–</span>
            </td>
            <td class="text sub">{{ entry.reason }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-else class="empty sub">보낸 명령이 없습니다. 다른 사람이나 다른 탭에서 보낸 명령은 여기에 나오지 않습니다.</p>
  </section>
</template>

<style scoped>
.pad {
  padding: 20px 24px 8px;
}
.empty {
  padding: 16px 24px 28px;
}
</style>
