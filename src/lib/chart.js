import { BarController, BarElement, CategoryScale, Chart, LinearScale } from 'chart.js'

const css = getComputedStyle(document.documentElement)
const token = (name) => css.getPropertyValue(name).trim()

/** 캔버스는 CSS 변수를 읽지 못하므로 토큰 값을 한 번 꺼내 둔다 */
export const COLOR = {
  text3: token('--text-3'),
  grid: 'rgb(0 0 0 / 8%)',
  ink: token('--chart-ink'),
  bar: token('--chart-bar'),
  warn: token('--chart-warn'),
  bad: token('--chart-bad')
}

/** 위아래로 놓인 차트가 함께 쓰는 세로 기준선. 위치는 chart.$cursor */
const cursor = {
  id: 'cursor',
  beforeDatasetsDraw({ ctx, chartArea: area, scales: { x }, $cursor }) {
    if ($cursor === null || $cursor === undefined) return
    const at = Math.round(x.getPixelForValue($cursor)) + 0.5
    ctx.save()
    ctx.strokeStyle = 'rgb(0 0 0 / 28%)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(at, area.top)
    ctx.lineTo(at, area.bottom)
    ctx.stroke()
    ctx.restore()
  }
}

Chart.register(BarController, BarElement, CategoryScale, LinearScale, cursor)

Object.assign(Chart.defaults, { animation: false, maintainAspectRatio: false, color: COLOR.text3 })
Object.assign(Chart.defaults.font, { family: token('--font'), size: 12 })
Object.assign(Chart.defaults.interaction, { mode: 'index', intersect: false })

export { Chart }
