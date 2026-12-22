<script setup>
defineProps({
  label: { type: String, required: true },
  options: { type: Array, required: true },
  /** 조건을 걸지 않는 첫 항목의 이름. 빈 문자열이면 항목을 두지 않는다 */
  all: { type: String, default: '전체' }
})
const model = defineModel({ type: String, required: true })
</script>

<template>
  <label class="field">
    <span class="label">{{ label }}</span>
    <select v-model="model" class="select">
      <option v-if="all" value="">{{ all }}</option>
      <option v-for="option in options" :key="option.value" :value="option.value">{{ option.label }}</option>
    </select>
  </label>
</template>
