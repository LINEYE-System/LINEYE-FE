<script setup>
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import { Chart } from '@/lib/chart'

const props = defineProps({
  config: { type: Object, required: true },
  label: { type: String, required: true },
  height: { type: Number, default: 240 },
  /** 여러 차트가 함께 쓰는 세로 기준선의 항목 번호 */
  cursor: { type: Number, default: null }
})
const emit = defineEmits(['hover', 'pick'])
const canvas = useTemplateRef('canvas')
let chart

const indexAt = (event) => chart.getElementsAtEventForMode(event, 'index', { intersect: false }, true)[0]?.index ?? null
const redraw = () => chart.update()
function pick(event) {
  const index = indexAt(event)
  if (index !== null) emit('pick', index)
}

onMounted(() => {
  chart = new Chart(canvas.value, props.config)
  // 캔버스 글자는 웹폰트가 늦게 오면 대체 글꼴로 그려진 채 남는다
  document.fonts.addEventListener('loadingdone', redraw)
})
onBeforeUnmount(() => {
  document.fonts.removeEventListener('loadingdone', redraw)
  chart.destroy()
})
watch(
  () => props.config,
  ({ data, options }) => {
    Object.assign(chart, { data, options })
    chart.update()
  }
)
watch(
  () => props.cursor,
  (index) => {
    chart.$cursor = index
    chart.draw()
  }
)
</script>

<template>
  <div class="chart" :style="{ height: `${height}px` }">
    <canvas
      ref="canvas"
      role="img"
      :aria-label="label"
      @mousemove="emit('hover', indexAt($event))"
      @mouseleave="emit('hover', null)"
      @click="pick"
    />
  </div>
</template>

<style scoped>
.chart {
  position: relative;
}
</style>
