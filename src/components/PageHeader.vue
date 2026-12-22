<script setup>
import { ArrowLeft } from '@lucide/vue'

defineProps({
  title: { type: String, required: true },
  back: { type: Object, default: null }
})
</script>

<template>
  <header class="page-header">
    <RouterLink v-if="back" :to="back.to" class="back small">
      <ArrowLeft :size="16" :stroke-width="1.75" aria-hidden="true" />{{ back.label }}
    </RouterLink>
    <div class="row">
      <div class="title">
        <h1>{{ title }}</h1>
        <slot name="beside" />
      </div>
      <div class="side"><slot /></div>
    </div>
    <div v-if="$slots.meta" class="meta sub"><slot name="meta" /></div>
  </header>
</template>

<style scoped>
.page-header {
  margin-bottom: 20px;
}
.back {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 4px;
  color: var(--text-2);
}
.back:hover {
  color: var(--text);
}
.row,
.title,
.side {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}
.row {
  justify-content: space-between;
  gap: 12px 24px;
}
.title {
  gap: 4px 12px;
}
.side {
  gap: 8px 12px;
}
.meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  margin-top: 4px;
  font-size: 14px;
  line-height: 20px;
}
</style>
