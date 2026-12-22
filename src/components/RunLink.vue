<script setup>
// 작업 번호를 누르면 체결 이력에서 그 작업만 보여 준다. 체결 상세 화면(S03-D)이 생기면 그쪽으로 바꾼다
import { computed } from 'vue'
import { shortId } from '@/lib/format'

const props = defineProps({
  runId: { type: String, required: true },
  mode: { type: String, default: 'PRODUCTION' }
})
const query = computed(() => ({ runId: props.runId, from: '', to: '', ...(props.mode === 'TEST' && { mode: 'TEST' }) }))
</script>

<template>
  <RouterLink :to="{ path: '/runs', query }" class="link mono" :title="runId">{{ shortId(runId) }}</RouterLink>
</template>
