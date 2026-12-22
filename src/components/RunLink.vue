<script setup>
// 작업 번호. 체결 상세 화면(S03-D)이 생기면 여기만 링크로 바꾼다
import { shortId } from '@/lib/format'

defineProps({ runId: { type: String, required: true } })
</script>

<template>
  <span class="mono" :title="runId">{{ shortId(runId) }}</span>
</template>
