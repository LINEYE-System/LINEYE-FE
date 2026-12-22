<script setup>
defineProps({ record: { type: Object, required: true } })
const SECTIONS = [
  { key: 'inspectionNote', label: '점검 결과' },
  { key: 'cause', label: '원인' },
  { key: 'actionNote', label: '조치 내용' }
]
</script>

<template>
  <section class="card card-pad report">
    <div v-for="section in SECTIONS" :key="section.key">
      <h2>{{ section.label }}</h2>
      <p class="prose" :class="{ muted: !record[section.key] }">{{ record[section.key] || '적지 않음' }}</p>
    </div>
  </section>
</template>

<style scoped>
.report {
  display: grid;
  gap: 20px;
}
h2 {
  margin-bottom: 4px;
}
.prose {
  max-width: 72ch;
}
</style>
