<script setup>
import StatusTag from './StatusTag.vue'
import { session } from '@/composables/useSession'
import { isMyTurn, nextStep } from '@/lib/incident'
import { ALERT_TYPE, INCIDENT_STATUS, ROLE } from '@/lib/labels'
import { shortTime } from '@/lib/time'

defineProps({ items: { type: Array, required: true } })

const alertNames = (types) => types.map((type) => ALERT_TYPE[type].label).join(', ')
</script>

<template>
  <div class="table-wrap">
    <table class="table">
      <thead>
        <tr>
          <th scope="col">대응 건</th>
          <th scope="col">설비</th>
          <th scope="col">상태</th>
          <th scope="col">다음 할 일</th>
          <th scope="col">담당자</th>
          <th scope="col">경보</th>
          <th scope="col">최근 경보</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="incident in items" :key="incident.id" class="row-link">
          <td class="nowrap">
            <RouterLink :to="`/alerts/${incident.id}`" class="cover num">#{{ incident.id }}</RouterLink>
          </td>
          <td>{{ incident.machineId }}</td>
          <td><StatusTag :of="INCIDENT_STATUS" :value="incident.status" /></td>
          <td>
            <template v-if="nextStep(incident.status)">
              <strong v-if="isMyTurn(incident, session.user)" class="mine">{{ nextStep(incident.status).label }}</strong>
              <span v-else class="sub">
                {{ nextStep(incident.status).label }}
                <span class="muted">({{ incident.assigneeName && nextStep(incident.status).role === 'PRODUCTION' ? incident.assigneeName : ROLE[nextStep(incident.status).role] }})</span>
              </span>
            </template>
            <span v-else class="muted">없음</span>
          </td>
          <td class="nowrap">{{ incident.assigneeName ?? '–' }}</td>
          <td class="nowrap">
            {{ alertNames(incident.alertTypes) }} <span class="muted num">{{ incident.alertCount }}건</span>
          </td>
          <td class="nowrap num">{{ shortTime(incident.lastAt) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.table {
  min-width: 720px;
}
.mine {
  position: relative;
  font-weight: 600;
  color: var(--info);
}
</style>
