<script setup>
// 같은 가로축을 쓰는 작은 그래프 네 개. 크기가 다른 값을 한 축에 겹치지 않고 위아래로 맞춰 둔다.
import { computed, ref } from 'vue'
import ChartCanvas from './ChartCanvas.vue'
import { COLOR } from '@/lib/chart'
import { count } from '@/lib/format'
import { dayLabel, hourLabel } from '@/lib/time'

const props = defineProps({
  series: { type: Array, required: true },
  bucket: { type: String, required: true }
})
const PANELS = [
  { field: 'runTotal', label: '체결 작업', color: COLOR.bar, height: 176 },
  { field: 'runNok', label: 'NOK', color: COLOR.bad, height: 84 },
  { field: 'spcAbnormal', label: 'SPC 이상', color: COLOR.warn, height: 84 },
  { field: 'alertTotal', label: '경보', color: COLOR.ink, height: 84 }
]
const hovered = ref(null)
const labels = computed(() => props.series.map((s) => labelOf(s.start)))
function labelOf(start) {
  return props.bucket === 'DAY' ? dayLabel(start) : `${dayLabel(start)} ${hourLabel(start)}`
}
const sum = (field) => props.series.reduce((total, point) => total + point[field], 0)
const shown = (field) => (hovered.value === null ? sum(field) : props.series[hovered.value][field])

const panels = computed(() =>
  PANELS.map((panel, i) => ({
    ...panel,
    height: panel.height + (i === PANELS.length - 1 ? 24 : 0),
    config: {
      type: 'bar',
      data: {
        labels: labels.value,
        datasets: [
          {
            data: props.series.map((point) => point[panel.field]),
            backgroundColor: panel.color,
            borderRadius: { topLeft: 4, topRight: 4 },
            maxBarThickness: 24,
            categoryPercentage: 0.9,
            barPercentage: 0.9
          }
        ]
      },
      options: {
        layout: { padding: { top: 6 } },
        scales: {
          x: {
            border: { color: COLOR.grid },
            grid: { display: false },
            ticks: { display: i === PANELS.length - 1, maxRotation: 0, autoSkip: true, autoSkipPadding: 16 }
          },
          y: {
            beginAtZero: true,
            suggestedMax: 4,
            border: { display: false },
            grid: { color: COLOR.grid, drawTicks: false },
            ticks: { padding: 8, maxTicksLimit: i ? 3 : 5, precision: 0, callback: (v) => count(v) },
            afterFit: (scale) => (scale.width = 56)
          }
        }
      }
    }
  }))
)
</script>

<template>
  <div class="panels">
    <p class="small sub when" aria-live="off">{{ hovered === null ? '기간 합계' : labels[hovered] }}</p>
    <section v-for="panel in panels" :key="panel.field">
      <div class="side">
        <h3>{{ panel.label }}</h3>
        <p class="value">{{ count(shown(panel.field)) }}<small>건</small></p>
      </div>
      <ChartCanvas :config="panel.config" :height="panel.height" :cursor="hovered" :label="`${panel.label} 추이. 합계 ${count(sum(panel.field))}건`" @hover="hovered = $event" />
    </section>
  </div>
</template>

<style scoped>
.panels {
  display: grid;
  gap: 8px;
}
section {
  display: grid;
  grid-template-columns: 112px minmax(0, 1fr);
  gap: 16px;
}
h3 {
  color: var(--text-2);
  font-size: 13px;
  line-height: 20px;
  font-weight: 500;
}
.value {
  font-size: 20px;
  line-height: 28px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.value small {
  margin-left: 2px;
  color: var(--text-2);
  font-size: 13px;
  font-weight: 400;
}
@media (max-width: 640px) {
  section {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
  }
  .side {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
  }
}
</style>
