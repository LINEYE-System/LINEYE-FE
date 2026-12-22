<script setup>
// 양 끝 날짜를 포함하는 기간. API의 [from, to) 변환은 toPeriod가 맡는다.
import { computed } from 'vue'
import { addDays, today } from '@/lib/time'

const props = defineProps({
  from: { type: String, required: true },
  to: { type: String, required: true },
  label: { type: String, default: '기간' },
  presets: { type: Array, default: () => [1, 7, 30] },
  optional: Boolean
})
const emit = defineEmits(['change'])

const preset = computed(() => {
  if (!props.from && !props.to) return 'ALL'
  if (props.to !== today()) return ''
  return props.presets.find((days) => props.from === addDays(today(), 1 - days)) ?? ''
})
function choosePreset(value) {
  if (value === 'ALL') emit('change', { from: '', to: '' })
  else if (value) emit('change', { from: addDays(today(), 1 - Number(value)), to: today() })
}
function changeFrom(input) {
  const from = input.value
  if (!from && !props.optional) input.value = props.from // 기간이 꼭 필요한 화면에서는 비울 수 없다
  else emit('change', { from, to: props.to && from > props.to ? from : props.to })
}
function changeTo(input) {
  const to = input.value
  if (!to && !props.optional) input.value = props.to
  else emit('change', { from: to && props.from > to ? to : props.from, to })
}
</script>

<template>
  <div class="field" role="group" :aria-label="label">
    <span class="label" aria-hidden="true">{{ label }}</span>
    <div class="row">
      <select class="select" :value="preset" aria-label="기간 빠른 선택" @change="choosePreset($event.target.value)">
        <option v-for="days in presets" :key="days" :value="days">{{ days === 1 ? '오늘' : `최근 ${days}일` }}</option>
        <option v-if="optional" value="ALL">전체 기간</option>
        <option value="">직접 선택</option>
      </select>
      <input class="input" type="date" :value="from" aria-label="시작일" @change="changeFrom($event.target)" />
      <span class="muted" aria-hidden="true">~</span>
      <input class="input" type="date" :value="to" aria-label="종료일" @change="changeTo($event.target)" />
    </div>
  </div>
</template>

<style scoped>
.row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.row .select {
  width: 120px;
}
.row .input {
  width: 144px;
}
@media (max-width: 560px) {
  .row .select {
    width: 100%; /* 날짜 두 칸이 다음 줄에 나란히 놓인다 */
  }
}
</style>
