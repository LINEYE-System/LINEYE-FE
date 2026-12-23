<script setup>
// 체결 네 단계 중 지금 어디인지. 설비가 보고한 단계를 그대로 쓴다.
import { computed } from 'vue'
import { STAGES } from '@/lib/labels'

const props = defineProps({ stage: { type: String, required: true } })
const current = computed(() => STAGES.findIndex((item) => item.key === props.stage))
</script>

<template>
  <ol class="track" aria-label="체결 단계">
    <li v-for="(item, i) in STAGES" :key="item.key" :class="{ past: i < current, current: i === current }" :aria-current="i === current ? 'step' : undefined">
      <span class="bar" aria-hidden="true" />{{ item.label }}
    </li>
  </ol>
</template>

<style scoped>
.track {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
  color: var(--text-3);
  font-size: 13px;
  line-height: 20px;
}
.bar {
  display: block;
  height: 6px;
  margin-bottom: 4px;
  border-radius: 2px;
  background: var(--rail);
  transition: background-color var(--fast) var(--ease);
}
.past .bar {
  background: var(--chart-bar);
}
.current {
  color: var(--text);
  font-weight: 500;
}
.current .bar {
  background: var(--chart-ink);
}
</style>
