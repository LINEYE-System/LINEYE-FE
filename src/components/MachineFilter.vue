<script setup>
import FilterSelect from './FilterSelect.vue'
import { MACHINE_IDS } from '@/lib/labels'

const model = defineModel({ type: String, required: true })
const options = MACHINE_IDS.map((id) => ({ value: id, label: id }))
</script>

<template>
  <FilterSelect v-model="model" label="설비" :options="options" all="전체 설비" />
</template>
