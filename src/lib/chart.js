import { BarController, BarElement, CategoryScale, Chart, LinearScale, LineController, LineElement, PointElement, Tooltip } from 'chart.js'

const css = getComputedStyle(document.documentElement)
const token = (name) => css.getPropertyValue(name).trim()

/** 캔버스는 CSS 변수를 읽지 못하므로 토큰 값을 한 번 꺼내 둔다 */
export const COLOR = {
  text2: token('--text-2'),
  text3: token('--text-3'),
  surface: token('--surface'),
  accent: token('--accent'),
  grid: 'rgb(0 0 0 / 8%)',
  band: 'rgb(0 0 0 / 3.5%)',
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

const isNarrow = (chart) => chart.width < 480
/** 관리한계선의 이름과 값을 쓸 오른쪽 자리. 좁은 화면에서는 이름만 쓴다 */
export const limitSpace = (chart) => (isNarrow(chart) ? 40 : 92)

/** 관리한계선. 쓰는 그래프만 options.plugins.limits에 { band: [아래, 위], lines: [{ name, value, text, center }] }를 넣는다 */
const limits = {
  id: 'limits',
  beforeDatasetsDraw(chart, _, { band, lines }) {
    if (!lines) return
    const { ctx, chartArea: area, scales: { y } } = chart
    const [bottom, top] = band.map((value) => y.getPixelForValue(value))
    ctx.save()
    ctx.fillStyle = COLOR.band
    ctx.fillRect(area.left, top, area.width, bottom - top)
    ctx.textBaseline = 'middle'
    for (const { name, value, text, center } of lines) {
      const at = Math.round(y.getPixelForValue(value)) + 0.5
      ctx.strokeStyle = center ? 'rgb(0 0 0 / 32%)' : COLOR.text2
      ctx.lineWidth = 1
      ctx.setLineDash(center ? [] : [6, 4])
      ctx.beginPath()
      ctx.moveTo(area.left, at)
      ctx.lineTo(area.right, at)
      ctx.stroke()
      ctx.fillStyle = COLOR.text2
      ctx.font = `500 12px ${Chart.defaults.font.family}`
      ctx.fillText(name, area.right + 10, at)
      if (isNarrow(chart)) continue
      ctx.font = `400 12px ${Chart.defaults.font.family}`
      ctx.fillText(text, area.right + 40, at)
    }
    ctx.restore()
  }
}

Chart.register(BarController, BarElement, CategoryScale, LinearScale, LineController, LineElement, PointElement, Tooltip, cursor, limits)

Object.assign(Chart.defaults, { animation: false, maintainAspectRatio: false, color: COLOR.text3 })
Object.assign(Chart.defaults.font, { family: token('--font'), size: 12 })
Object.assign(Chart.defaults.interaction, { mode: 'index', intersect: false })
// 값을 그래프 옆에 쓰는 화면이 있어 말풍선은 쓰는 그래프에서만 켠다
Object.assign(Chart.defaults.plugins.tooltip, {
  enabled: false,
  backgroundColor: COLOR.accent,
  titleFont: { size: 13, weight: '500' },
  bodyFont: { size: 13 },
  bodySpacing: 4,
  padding: 12,
  cornerRadius: 10,
  caretSize: 0,
  caretPadding: 12,
  displayColors: false
})

export { Chart }
