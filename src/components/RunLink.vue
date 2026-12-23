<script setup>
import { shortId } from '@/lib/format'

defineProps({ runId: { type: String, required: true } })
</script>

<template>
  <RouterLink :to="`/runs/${runId}`" class="link mono" :title="runId">{{ shortId(runId) }}</RouterLink>
</template>
