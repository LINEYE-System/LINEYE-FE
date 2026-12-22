<script setup>
import { computed } from 'vue'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { count } from '@/lib/format'

const props = defineProps({ page: { type: Object, required: true }, unit: { type: String, default: '건' } })
defineEmits(['change'])

const last = computed(() => Math.max(0, Math.ceil(props.page.total / props.page.size) - 1))
const first = computed(() => props.page.page * props.page.size + 1)
const end = computed(() => Math.min(props.page.total, (props.page.page + 1) * props.page.size))
</script>

<template>
  <nav v-if="page.total" class="pagination small" aria-label="페이지">
    <span class="sub num">{{ count(first) }}–{{ count(end) }} / 전체 {{ count(page.total) }}{{ unit }}</span>
    <div v-if="last > 0" class="actions">
      <button class="btn small" type="button" :disabled="page.page === 0" @click="$emit('change', page.page - 1)">
        <ChevronLeft :size="16" :stroke-width="1.75" aria-hidden="true" />이전
      </button>
      <span class="num current">{{ page.page + 1 }} / {{ last + 1 }}</span>
      <button class="btn small" type="button" :disabled="page.page >= last" @click="$emit('change', page.page + 1)">
        다음<ChevronRight :size="16" :stroke-width="1.75" aria-hidden="true" />
      </button>
    </div>
  </nav>
</template>

<style scoped>
.pagination {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  min-height: 56px;
  padding: 12px 24px;
  border-top: 1px solid var(--hairline);
}
.current {
  display: grid;
  place-items: center;
  min-width: 56px;
}
</style>
