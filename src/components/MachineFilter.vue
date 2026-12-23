<script setup>
import { computed } from 'vue'
import FilterSelect from './FilterSelect.vue'
import { machineIds, useMachines } from '@/composables/useMachines'

const model = defineModel({ type: String, required: true })
useMachines({ interval: 0 })
const options = computed(() => machineIds.value.map((id) => ({ value: id, label: id })))
</script>

<template>
  <FilterSelect v-model="model" label="설비" :options="options" all="전체 설비" />
</template>
