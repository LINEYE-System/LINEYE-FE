<script setup>
// 체결 라인 3D. 그림 위의 이름표와 누르는 영역은 HTML이라 글자가 또렷하고 키보드로도 쓸 수 있다.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import StationCard from './StationCard.vue'
import StationTag from './StationTag.vue'
import { createLine } from '@/scene/line'

const props = defineProps({ stations: { type: Array, required: true } })
const emit = defineEmits(['fail'])

// 아래 CSS에서 정한 크기에 여백을 더한 값이다
const CARD = 324 // 설명 칸의 폭
const LABEL = 80 // 세 줄짜리 이름표의 높이
const box = useTemplateRef('box')
const canvas = useTemplateRef('canvas')
const card = useTemplateRef('card')
const buttons = useTemplateRef('buttons')
const layout = ref([])
const selected = ref(null)
const settled = ref(false) // 카메라가 멈춰야 이름표가 설비와 맞는다
const station = computed(() => props.stations[selected.value])
let line
let observer
let returnTo = null // 전체 보기로 돌아온 뒤 초점을 돌려줄 설비

onMounted(() => {
  try {
    line = createLine(canvas.value, {
      names: props.stations.map((s) => s.id),
      calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
      onSettle
    })
  } catch {
    return emit('fail') // WebGL을 쓸 수 없는 환경이면 글자판으로 바꾼다
  }
  observer = new ResizeObserver(([{ contentRect }]) => {
    layout.value = line.resize(contentRect.width, contentRect.height, { label: LABEL, card: CARD })
  })
  observer.observe(box.value)
  watch(() => props.stations, line.update, { immediate: true })
})
onBeforeUnmount(() => {
  observer?.disconnect()
  line?.dispose()
})

/** 이름표가 다시 보인 뒤에야 초점을 옮길 수 있다 */
async function onSettle() {
  settled.value = true
  if (returnTo === null || selected.value !== null) return
  await nextTick()
  buttons.value[returnTo].focus({ preventScroll: true })
  returnTo = null
}
async function select(index) {
  const from = selected.value
  selected.value = index
  settled.value = false
  line.focus(index)
  await nextTick()
  if (index === null) returnTo = from
  else card.value.$el.querySelector('button').focus({ preventScroll: true })
}
const place = ({ left, top, width, height }) => ({ left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` })
</script>

<template>
  <div ref="box" class="line-scene" @keydown.esc="selected !== null && select(null)">
    <canvas ref="canvas" aria-hidden="true" @webglcontextlost="$emit('fail')" />
    <ul :class="{ away: !settled || selected !== null }">
      <li v-for="(s, i) in stations" :key="s.id" :class="i < 4 ? 'back' : 'front'" :style="layout[i] && place(layout[i])">
        <button ref="buttons" type="button" :aria-label="`${s.id} 가까이 보기`" @click="select(i)" />
        <StationTag v-if="layout[i]" :station="s" />
      </li>
    </ul>
    <StationCard v-if="station" ref="card" class="detail" :station="station" @close="select(null)" />
  </div>
</template>

<style scoped>
/* 어두운 장면 위의 글자와 선. 안에 놓인 부품들이 이 값을 그대로 물려받는다 */
.line-scene {
  --surface: #262626;
  --raised: rgb(255 255 255 / 10%);
  --hover: rgb(255 255 255 / 8%);
  --hairline: rgb(255 255 255 / 12%);
  --border: rgb(255 255 255 / 24%);
  --text: #eef2f6;
  --text-2: #c5cdd6;
  --text-3: #9da7b3;
  --accent: #ffffff;
  --on-accent: #111111;
  --lamp-info: #6d9cfe;
  --info: #a1caff;
  --bad: #ffaea7;
  --warn: #eec448;

  position: absolute;
  inset: 0;
  overflow: hidden;
  color: var(--text);
}
canvas {
  display: block;
  width: 100%;
  height: 100%;
}
ul {
  transition: opacity 240ms var(--ease);
}
/* 사라질 때만 늦게 숨긴다. 나타날 때는 바로 보여야 초점을 돌려줄 수 있다 */
.away {
  visibility: hidden;
  opacity: 0;
  transition:
    opacity 240ms var(--ease),
    visibility 0s 240ms;
}
li {
  position: absolute;
}
li:hover .tag {
  background: rgb(48 48 48 / 94%);
}
li.front {
  z-index: 1;
}
button {
  position: absolute;
  inset: 0;
  padding: 0;
  border: 0;
  border-radius: var(--radius);
  background: transparent;
}
.tag {
  position: absolute;
  left: 50%;
  padding: 6px 10px;
  border-radius: var(--radius);
  background: rgb(27 27 27 / 80%);
  transform: translateX(-50%);
}
.back .tag {
  bottom: calc(100% + 8px);
}
.front .tag {
  top: calc(100% + 8px);
}
.detail {
  position: absolute;
  z-index: 2;
  top: 16px;
  right: 16px;
  width: 308px;
  max-height: calc(100% - 32px);
}
</style>
