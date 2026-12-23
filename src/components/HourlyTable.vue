<script setup>
// 시간대별 체결 수는 막대로, 드물게 나오는 NOK와 SPC 이상은 같은 칸에 숫자로 둔다.
// 크기가 수백 배 다른 두 값을 한 축에 그리면 이상 건수가 보이지 않는다.
import { computed, onMounted, ref } from 'vue'
import { count } from '@/lib/format'
import { dayLabel, hourLabel } from '@/lib/time'

const props = defineProps({
  series: { type: Array, required: true },
  bucket: { type: String, required: true }
})
const HOURS = 24
const slots = computed(() => {
  if (props.bucket === 'DAY') return props.series.map((point) => ({ ...point, label: dayLabel(point.start) }))
  // 오늘의 남은 시간도 빈칸으로 두어 축이 매시간 흔들리지 않게 한다
  return Array.from({ length: HOURS }, (_, i) => {
    const point = props.series[i]
    const isPast = point && new Date(point.start) <= Date.now()
    return isPast ? { ...point, label: hourLabel(point.start) } : { start: i, label: `${String(i).padStart(2, '0')}시`, future: true }
  })
})
const peak = computed(() => Math.max(1, ...slots.value.map((s) => s.runTotal ?? 0)))
const peakIndex = computed(() => slots.value.findIndex((s) => s.runTotal === peak.value))
const cell = (slot, value) => (slot.future ? '' : value ? count(value) : '·')

// 좁은 화면에서는 가장 최근 시간대가 보이는 자리에서 시작한다
const wrap = ref(null)
onMounted(() => {
  const cell = wrap.value.querySelectorAll('.axis td')[slots.value.findLastIndex((slot) => !slot.future)]
  wrap.value.scrollLeft = cell.offsetLeft + cell.offsetWidth - wrap.value.clientWidth
})
</script>

<template>
  <div ref="wrap" class="table-wrap" role="region" :aria-label="bucket === 'DAY' ? '날짜별 체결 수' : '시간대별 체결 수'" tabindex="0">
    <table class="hourly" :class="{ days: bucket === 'DAY' }">
      <tbody>
        <tr class="bars">
          <th scope="row">체결 작업</th>
          <td v-for="(slot, i) in slots" :key="slot.start">
            <span v-if="!slot.future" class="column" :title="`${slot.label} ${count(slot.runTotal)}건`">
              <span v-if="i === peakIndex || bucket === 'DAY'" class="top num">{{ count(slot.runTotal) }}</span>
              <span v-else class="sr-only">{{ count(slot.runTotal) }}건</span>
              <span class="bar" :style="{ height: `${(slot.runTotal / peak) * 100}%` }" />
            </span>
          </td>
        </tr>
        <tr class="axis">
          <th scope="row"><span class="sr-only">{{ bucket === 'DAY' ? '날짜' : '시각' }}</span></th>
          <td v-for="slot in slots" :key="slot.start" class="num">{{ slot.label }}</td>
        </tr>
        <tr>
          <th scope="row">NOK</th>
          <td v-for="slot in slots" :key="slot.start" class="num" :class="slot.runNok ? 'is-bad' : 'zero'">{{ cell(slot, slot.runNok) }}</td>
        </tr>
        <tr>
          <th scope="row">SPC 이상</th>
          <td v-for="slot in slots" :key="slot.start" class="num" :class="slot.spcAbnormal ? 'is-warn' : 'zero'">{{ cell(slot, slot.spcAbnormal) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.hourly {
  width: 100%;
  min-width: 880px;
  border-collapse: separate;
  border-spacing: 2px;
  table-layout: fixed;
  font-size: 13px;
  line-height: 20px;
}
th {
  position: sticky;
  left: 0;
  z-index: 2;
  width: 88px;
  padding: 0;
  background: var(--surface);
  color: var(--text-2);
  font-weight: 500;
  text-align: left;
  white-space: nowrap;
}
td {
  height: 28px;
  padding: 0;
  border-radius: var(--radius-s);
  text-align: center;
}
.bars th {
  vertical-align: bottom;
}
.bars td {
  height: 136px;
}
.column {
  display: grid;
  grid-template-rows: 1fr;
  align-items: end;
  justify-items: center;
  height: 136px;
  padding-top: 20px;
}
.column > * {
  grid-area: 1 / 1;
}
.bar {
  position: relative;
  width: min(24px, 72%);
  min-height: 1px;
  border-radius: 4px 4px 0 0;
  background: var(--chart-bar);
}
.top {
  z-index: 1;
  align-self: start;
  margin-top: -20px;
  color: var(--text-2);
  font-size: 12px;
}
.axis td {
  height: 24px;
  border-top: 1px solid var(--hairline);
  border-radius: 0;
  color: var(--text-3);
  font-size: 12px;
  white-space: nowrap;
}
.zero {
  color: var(--text-3);
}
.is-bad {
  background: var(--bad-soft);
  color: var(--on-bad-soft);
  font-weight: 600;
}
.is-warn {
  background: var(--warn-soft);
  color: var(--on-warn-soft);
  font-weight: 600;
}
.days {
  min-width: 560px;
}
</style>
