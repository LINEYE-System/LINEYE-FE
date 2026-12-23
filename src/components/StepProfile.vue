<script setup>
// 네 단계의 종료값. 표의 열과 선의 점이 같은 자리에 놓인다.
import { computed } from 'vue'
import { Check, X } from '@lucide/vue'
import { STAGES } from '@/lib/labels'
import { fixed } from '@/lib/format'

const props = defineProps({ steps: { type: Array, required: true } })

const HEIGHT = 128
const columns = computed(() => STAGES.map((stage) => ({ ...stage, step: props.steps.find((s) => s.name === stage.key) ?? null })))
const top = computed(() => Math.max(1.6, ...props.steps.map((s) => s.torqueNm ?? 0)) * 1.1)
const dots = computed(() =>
  columns.value.flatMap(({ step }, i) =>
    step && step.torqueNm !== null
      ? [{ x: (i + 0.5) * 25, y: (1 - step.torqueNm / top.value) * 100, ok: step.result === 'OK' }]
      : []
  )
)
const rows = [
  { label: '종료 토크 (Nm)', field: 'torqueNm', digits: 3 },
  { label: '회전각 (°)', field: 'angleDeg', digits: 2 },
  { label: '소요 시간 (s)', field: 'timeSec', digits: 3 }
]
</script>

<template>
  <div class="table-wrap">
    <table class="table steps">
      <thead>
        <tr>
          <th scope="col"><span class="sr-only">항목</span></th>
          <th v-for="column in columns" :key="column.key" scope="col">{{ column.label }}</th>
        </tr>
      </thead>
      <tbody>
        <tr class="plot-row" aria-hidden="true">
          <th class="small muted">단계별<br />토크 변화</th>
          <td colspan="4">
            <div class="plot" :style="{ height: `${HEIGHT}px` }">
              <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                <polyline :points="[{ x: 0, y: 100 }, ...dots].map((d) => `${d.x},${d.y}`).join(' ')" />
              </svg>
              <span
                v-for="dot in dots"
                :key="dot.x"
                class="dot"
                :class="{ nok: !dot.ok }"
                :style="{ left: `${dot.x}%`, top: `${dot.y}%` }"
              />
            </div>
          </td>
        </tr>
        <tr>
          <th scope="row">장비 판정</th>
          <td v-for="{ key, step } in columns" :key="key">
            <span v-if="!step" class="muted">미도달</span>
            <span v-else class="verdict" :class="{ bad: step.result === 'NOK' }">
              <component :is="step.result === 'OK' ? Check : X" :size="16" :stroke-width="1.75" aria-hidden="true" />
              {{ step.result }}
            </span>
          </td>
        </tr>
        <tr v-for="row in rows" :key="row.field">
          <th scope="row">{{ row.label }}</th>
          <td v-for="{ key, step } in columns" :key="key" class="num">{{ fixed(step?.[row.field], row.digits) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.steps {
  min-width: 560px;
  table-layout: fixed;
}
.steps th:first-child {
  width: 136px;
}
.steps th[scope='col'] {
  color: var(--text);
  font-size: 14px;
}
.steps th[scope='col'],
.steps td {
  text-align: center;
}
.steps td:last-child,
.steps th:last-child {
  padding-right: 12px;
}
.plot-row th {
  vertical-align: middle;
  line-height: 20px;
}
.plot-row td {
  padding: 0;
}
.plot {
  position: relative;
  background: linear-gradient(to right, var(--hairline) 1px, transparent 1px) 0 0 / 25% 100%;
}
.plot svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
polyline {
  fill: none;
  stroke: var(--chart-ink);
  stroke-width: 2;
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
}
.dot {
  position: absolute;
  width: 10px;
  height: 10px;
  margin: -5px;
  border-radius: 50%;
  background: var(--chart-ink);
  box-shadow: 0 0 0 2px var(--surface);
}
.dot.nok {
  background: var(--chart-bad);
}
.verdict {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  line-height: 20px;
  vertical-align: bottom;
}
</style>
