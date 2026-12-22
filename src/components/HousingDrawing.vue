<script setup>
// 하우징을 위에서 본 그림. 좌우 나사의 확인 선으로 체결 결과를 보여 준다.
import { computed } from 'vue'

const props = defineProps({
  left: { type: String, default: null },
  right: { type: String, default: null }
})
const screws = computed(() => [
  { x: 92, label: '좌측', result: props.left },
  { x: 268, label: '우측', result: props.right }
])
const label = computed(() => screws.value.map((s) => `${s.label} ${s.result ?? '미체결'}`).join(', '))
</script>

<template>
  <svg viewBox="0 0 360 184" role="img" :aria-label="label">
    <rect x="12" y="32" width="336" height="120" rx="18" class="body" />
    <rect x="132" y="52" width="96" height="80" rx="10" class="window" />
    <path d="M12 74h18M12 110h18M330 74h18M330 110h18" class="edge" />
    <g v-for="screw in screws" :key="screw.label" :transform="`translate(${screw.x} 92)`" :class="screw.result === 'NOK' ? 'nok' : screw.result ? 'ok' : 'none'">
      <circle r="33" class="seat" />
      <circle r="23" class="head" />
      <template v-if="screw.result">
        <path d="M0-9.5 2.6-4.9l5.4-.2-2.8 4.6L8 4.1l-5.4-.1L0 8.6l-2.6-4.6-5.4.1 2.8-4.6L-8-5.1l5.4.2Z" class="torx" transform="scale(1.25)" />
        <path d="M9.5-9.5 16-16" class="paint" />
        <path :d="screw.result === 'OK' ? 'M16.8-16.8 27-27' : 'M23.6 2.5 38 4'" class="paint" />
      </template>
    </g>
    <text v-for="screw in screws" :key="screw.label" :x="screw.x" y="175" text-anchor="middle">{{ screw.label }} {{ screw.result ?? '미체결' }}</text>
  </svg>
</template>

<style scoped>
svg {
  display: block;
  width: 100%;
  max-width: 440px;
  height: auto;
}
.body {
  fill: #e6e9ec;
  stroke: #c3c9d0;
}
.window {
  fill: #d8dce1;
}
.edge {
  stroke: #c3c9d0;
}
.seat {
  fill: #d4d9de;
}
.head {
  fill: #8d96a1;
}
.torx {
  fill: #4b535e;
}
.paint {
  stroke: var(--lamp-info);
  stroke-width: 6;
  stroke-linecap: round;
}
.nok .paint {
  stroke: var(--bad);
}
.none .seat {
  fill: none;
  stroke: #aeb5be;
  stroke-width: 1.5;
  stroke-dasharray: 5 5;
}
.none .head {
  fill: #c3c9d0;
  r: 8px;
}
text {
  fill: var(--text-2);
  font: 500 13px var(--font);
}
</style>
