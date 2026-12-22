<script setup>
// 화면 값이 언제 것인지 알린다. 갱신이 늦거나 실패하면 숫자가 최신이 아니라는 사실을 숨기지 않는다.
import { computed } from 'vue'
import { useNow } from '@/composables/useNow'
import { clock } from '@/lib/time'

const props = defineProps({ state: { type: Object, required: true } })
const now = useNow()
const late = computed(
  () => props.state.interval && !document.hidden && now.value - props.state.updatedAt > props.state.interval * 3
)
</script>

<template>
  <p v-if="state.updatedAt" class="live small" :class="state.error || late ? 'warn' : 'muted'" role="status">
    <template v-if="state.error">갱신 실패, {{ clock(state.updatedAt) }} 기준</template>
    <template v-else-if="late">갱신 지연, {{ clock(state.updatedAt) }} 기준</template>
    <template v-else><span class="num" aria-live="off">{{ clock(state.updatedAt) }}</span> 갱신</template>
    <button v-if="state.error" class="btn small" type="button" @click="state.reload()">다시 시도</button>
  </p>
</template>

<style scoped>
.live {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 32px;
  white-space: nowrap;
}
</style>
