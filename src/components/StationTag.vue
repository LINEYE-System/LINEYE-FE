<script setup>
// 설비 한 대의 이름표. 상태, 이상이 난 자리, 대응 건을 한 줄씩 쓴다
import { INCIDENT_STATUS } from '@/lib/labels'
import { spotText } from '@/lib/station'

defineProps({ station: { type: Object, required: true } })
</script>

<template>
  <div class="tag">
    <p class="now">
      <span class="lamp" :class="station.lamp && `is-${station.lamp}`" aria-hidden="true" />
      <span>{{ station.text }}</span>
    </p>
    <template v-if="station.incident">
      <p class="spot" :class="station.fault.tone">{{ station.spot ? spotText(station.spot) : '이상' }}</p>
      <p>
        <RouterLink :to="`/alerts/${station.incident.id}`" class="link">대응 #{{ station.incident.id }}</RouterLink>
        <span class="muted">{{ INCIDENT_STATUS[station.incident.status].label }}</span>
      </p>
    </template>
  </div>
</template>

<style scoped>
.tag {
  font-size: 13px;
  line-height: 18px;
  white-space: nowrap;
}
p {
  display: flex;
  align-items: center;
  gap: 6px;
}
.now {
  font-weight: 500;
}
.lamp {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1.5px solid var(--lamp-idle);
}
.is-ok {
  border-color: var(--lamp-ok);
  background: var(--lamp-ok);
}
.is-info {
  border-color: var(--lamp-info);
  background: var(--lamp-info);
}
.is-bad {
  border-color: var(--lamp-bad);
  background: var(--lamp-bad);
}
.spot {
  font-weight: 500;
}
.link {
  position: relative; /* 설비 전체를 덮는 누르는 영역보다 위에 둔다 */
  z-index: 1;
}
</style>
