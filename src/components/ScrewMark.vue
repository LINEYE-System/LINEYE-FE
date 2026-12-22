<script setup>
// 체결 뒤 나사 머리에서 모재까지 긋는 확인 선(아이마킹).
// 선이 이어지면 OK, 어긋나면 NOK, 점선 원은 아직 체결하지 않은 자리다.
import { computed } from 'vue'

const props = defineProps({
  result: { type: String, default: null },
  size: { type: Number, default: 20 }
})
const tone = computed(() => ({ OK: 'is-ok', NOK: 'is-nok' })[props.result] ?? 'is-none')
</script>

<template>
  <span class="screw-mark" :class="tone">
    <svg viewBox="0 0 20 20" :width="size" :height="size" aria-hidden="true">
      <circle cx="8.5" cy="11.5" r="6.25" />
      <template v-if="result">
        <path class="paint" d="m8.5 11.5 4.1-4.1" />
        <path class="paint" :d="result === 'OK' ? 'm12.9 7.1 4.4-4.4' : 'm14.9 12.6 4.1.7'" />
      </template>
    </svg>
    {{ result ?? '미체결' }}
  </span>
</template>

<style scoped>
.screw-mark {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  line-height: 20px;
  vertical-align: bottom;
  white-space: nowrap;
}
svg {
  fill: none;
  stroke-linecap: round;
}
circle {
  stroke: var(--text-3);
  stroke-width: 1.5;
}
.paint {
  stroke: var(--lamp-info);
  stroke-width: 2.25;
}
.is-nok {
  color: var(--bad);
  font-weight: 600;
}
.is-nok circle,
.is-nok .paint {
  stroke: var(--bad);
}
.is-none {
  color: var(--text-3);
}
.is-none circle {
  stroke-dasharray: 2.6 2.3;
}
</style>
