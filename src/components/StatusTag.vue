<script setup>
import { computed } from 'vue'

/** of: labels.js의 대응표, value: 서버 값 */
const props = defineProps({
  of: { type: Object, required: true },
  value: { type: String, required: true }
})
const item = computed(() => props.of[props.value] ?? { label: props.value, tone: 'idle' })
</script>

<template>
  <span class="tag" :class="`is-${item.tone}`">{{ item.label }}</span>
</template>

<style scoped>
.tag {
  display: inline-block;
  padding: 0 8px;
  border-radius: var(--radius-full);
  font-size: 12px;
  line-height: 20px;
  font-weight: 500;
  white-space: nowrap;
}
.is-ok {
  background: var(--ok-soft);
  color: var(--on-ok-soft);
}
.is-warn {
  background: var(--warn-soft);
  color: var(--on-warn-soft);
}
.is-bad {
  background: var(--bad-soft);
  color: var(--on-bad-soft);
}
.is-info {
  background: var(--info-soft);
  color: var(--on-info-soft);
}
.is-idle {
  background: var(--rail);
  color: var(--accent);
}
.is-plain {
  padding-inline: 0;
  font-size: 14px;
  font-weight: 400;
}
</style>
