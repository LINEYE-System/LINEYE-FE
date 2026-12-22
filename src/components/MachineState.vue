<script setup>
// 설비가 마지막으로 보고한 상태. 연결이 끊겼으면 지금 상태처럼 보이지 않게 빈 등으로 그린다.
import { computed } from 'vue'
import { useNow } from '@/composables/useNow'
import { MACHINE_STATE } from '@/lib/labels'
import { isConnected } from '@/lib/machine'

const props = defineProps({
  machine: { type: Object, required: true },
  lampOnly: Boolean
})
const now = useNow()
const connected = computed(() => isConnected(props.machine, now.value))
const state = computed(() => MACHINE_STATE[props.machine.reportedState])
const text = computed(() => (connected.value ? state.value.label : `연결 끊김, 마지막 상태 ${state.value.label}`))
</script>

<template>
  <span class="state" :title="lampOnly ? text : undefined">
    <span class="lamp" :class="connected ? `is-${state.tone}` : 'is-off'" aria-hidden="true" />
    <span :class="{ 'sr-only': lampOnly }">{{ text }}</span>
  </span>
</template>

<style scoped>
.state {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.lamp {
  flex: none;
  width: 10px;
  height: 10px;
  border-radius: 50%;
}
.is-ok {
  background: var(--lamp-ok);
}
.is-bad {
  background: var(--lamp-bad);
}
.is-info {
  background: var(--lamp-info);
}
.is-idle {
  background: var(--lamp-idle);
}
.is-off {
  border: 1.5px dashed var(--lamp-idle);
}
</style>
