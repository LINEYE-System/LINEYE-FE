<script setup>
// I-MR 관리도. 위는 측정값, 아래는 직전 작업과의 차이(이동범위)다. 두 그래프는 같은 작업 순서를 가로축으로 쓴다.
import { computed, ref } from 'vue'
import ChartCanvas from './ChartCanvas.vue'
import { COLOR, limitSpace } from '@/lib/chart'
import { METRICS, fixed, measure } from '@/lib/format'
import { verdict } from '@/lib/spc'

const props = defineProps({
  metric: { type: String, required: true },
  baseline: { type: Object, required: true },
  /** 작업 순서대로다. 신호(iSignal, mrSignal)는 관리한계를 벗어나면 true다 */
  points: { type: Array, required: true },
  selected: { type: String, default: null }
})
const emit = defineEmits(['select'])

const MR_FACTOR = 3.267 // 이동범위 상한 = 3.267 × 이동범위 평균
const REACH = 2.6 // 관리한계 폭의 이 배수까지만 그린다. 더 벗어난 값은 가장자리에 삼각형으로 둔다

const hovered = ref(null)
const item = computed(() => METRICS[props.metric])
const chosen = computed(() => props.points.findIndex((point) => point.runId === props.selected))

const panels = computed(() => {
  const { cl, ucl, lcl, mrUcl } = props.baseline
  const line = (name, value, center = false) => ({ name, value, center, text: fixed(value, item.value.digits) })
  return [
    {
      field: 'value',
      signal: 'iSignal',
      title: '개별값',
      note: `${item.value.label} (${item.value.unit})`,
      height: 300,
      band: [lcl, ucl],
      lines: [line('UCL', ucl), line('CL', cl, true), line('LCL', lcl)],
      view: [cl - (ucl - cl) * REACH, cl + (ucl - cl) * REACH]
    },
    {
      field: 'mr',
      signal: 'mrSignal',
      title: '이동범위',
      note: `직전 작업과의 차이 (${item.value.unit})`,
      height: 168,
      band: [0, mrUcl],
      lines: [line('UCL', mrUcl), line('평균', mrUcl / MR_FACTOR, true)],
      view: [0, mrUcl * REACH]
    }
  ].map((panel) => ({ ...panel, ...draw(panel) }))
})
const cutOff = computed(() => panels.value.reduce((sum, panel) => sum + panel.cutOff, 0))
const summary = computed(() => {
  const count = (key) => props.points.filter((point) => point[key]).length
  return `작업 ${props.points.length}건 중 측정값 이탈 ${count('iSignal')}건, 이동범위 이탈 ${count('mrSignal')}건`
})

/** 이탈이 없으면 한계선 가까이로 좁히고, 있으면 그 값까지 보이게 넓힌다 */
function rangeOf(values, { band, view: [low, high] }) {
  const all = [...values.filter((value) => value !== null), ...band]
  const min = Math.max(Math.min(...all), low)
  const max = Math.min(Math.max(...all), high)
  const space = (max - min) * 0.08
  return { min: low === 0 ? 0 : min - space, max: max + space }
}

/** 가로축 숫자. 좁아도 겹치지 않는 간격으로 5, 10, 20처럼 끊어 쓴다 */
function orderLabel(index) {
  const step = [1, 5, 10, 20, 50].find((size) => ((this.max + 1) / size) * 32 < this.width) ?? 100
  return (index + 1) % step ? '' : index + 1
}

function draw({ field, signal, band, lines, view }) {
  const [low, high] = view
  const values = props.points.map((point) => point[field])
  const { min, max } = rangeOf(values, { band, view })
  const isOut = (i) => props.points[i][signal]
  const isCut = (i) => values[i] !== null && (values[i] < low || values[i] > high)
  const each = (pick) => values.map((_, i) => pick(i))
  const size = values.length > 120 ? 1.5 : values.length > 40 ? 2.5 : 4 // 점이 많을수록 작게 그려야 선이 보인다

  const config = {
    type: 'line',
    data: {
      labels: values.map((_, i) => i),
      datasets: [
        {
          data: values.map((value) => (value === null ? null : Math.min(high, Math.max(low, value)))),
          borderColor: COLOR.ink,
          borderWidth: values.length > 120 ? 1 : 1.5,
          borderJoinStyle: 'round',
          clip: 8,
          pointStyle: each((i) => (isCut(i) ? 'triangle' : 'circle')),
          pointRotation: each((i) => (values[i] < low ? 180 : 0)),
          pointRadius: each((i) => (i === chosen.value || isCut(i) ? 6.5 : isOut(i) ? 5 : size)),
          pointHoverRadius: each((i) => (isOut(i) || i === chosen.value ? 6.5 : 5)),
          pointBackgroundColor: each((i) => (isOut(i) ? COLOR.warn : COLOR.ink)),
          pointHoverBackgroundColor: each((i) => (isOut(i) ? COLOR.warn : COLOR.ink)),
          pointBorderColor: each((i) => (i === chosen.value ? COLOR.accent : COLOR.surface)),
          pointHoverBorderColor: each((i) => (i === chosen.value ? COLOR.accent : COLOR.surface)),
          pointBorderWidth: each((i) => (i === chosen.value ? 2.5 : isOut(i) ? 1.5 : 0))
        }
      ]
    },
    options: {
      layout: { padding: ({ chart }) => ({ top: 8, right: limitSpace(chart) }) },
      onHover: (event, elements, chart) => (chart.canvas.style.cursor = 'pointer'),
      scales: {
        x: {
          border: { color: COLOR.grid },
          grid: { display: false },
          ticks: { maxRotation: 0, autoSkip: false, callback: orderLabel }
        },
        y: {
          min,
          max,
          border: { display: false },
          grid: { color: COLOR.grid, drawTicks: false },
          ticks: { padding: 8, maxTicksLimit: field === 'mr' ? 5 : 8, callback: (v) => (v === min || v === max ? '' : fixed(v, item.value.digits)) },
          afterFit: (scale) => (scale.width = 60) // 두 그래프의 세로축 폭을 맞춰야 같은 작업이 위아래로 놓인다
        }
      },
      plugins: { limits: { band, lines }, tooltip: { enabled: true, callbacks: { title: ([{ dataIndex: i }]) => `${i + 1}번째 작업`, label: tipOf } } }
    }
  }
  return { config, cutOff: values.filter((_, i) => isCut(i)).length }
}

/** 어느 그래프에 올려도 그 작업의 두 값을 같이 보여 준다 */
function tipOf({ dataIndex }) {
  const point = props.points[dataIndex]
  return [
    `${item.value.label} ${measure(props.metric, point.value)}`,
    `직전 작업과의 차이 ${measure(props.metric, point.mr)}`,
    verdict(point)
  ]
}
</script>

<template>
  <div class="control-chart">
    <section v-for="panel in panels" :key="panel.field">
      <h3>{{ panel.title }} <span class="muted small">{{ panel.note }}</span></h3>
      <ChartCanvas
        :config="panel.config"
        :height="panel.height"
        :cursor="hovered"
        :label="`${item.label} ${panel.title} 관리도. ${summary}`"
        @hover="hovered = $event"
        @pick="emit('select', points[$event].runId)"
      />
    </section>
    <p class="small muted">
      가로축은 작업 순서입니다. 선이 끊긴 곳은 값이 없는 작업입니다.
      <template v-if="cutOff">삼각형({{ cutOff }}건)은 그래프 범위를 벗어난 값이라 끝에 붙여 그렸습니다.</template>
    </p>
  </div>
</template>

<style scoped>
.control-chart {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
}
h3 {
  margin-bottom: 4px;
}
h3 span {
  font-weight: 400;
}
</style>
