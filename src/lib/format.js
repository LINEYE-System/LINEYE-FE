const integer = new Intl.NumberFormat('ko-KR')
const EMPTY = '–'

export const count = (value) => (value === null || value === undefined ? EMPTY : integer.format(value))

/** 비율(0~1)을 백분율로. 분모가 0이라 null이면 0%와 헷갈리지 않게 '–'로 쓴다 */
export const percent = (ratio) => (ratio === null || ratio === undefined ? EMPTY : `${(ratio * 100).toFixed(2)}%`)

export const METRICS = {
  FINAL_TORQUE: { label: '최종 토크', unit: 'Nm', digits: 3, field: 'finalTorqueNm' },
  FINAL_ANGLE: { label: '최종 회전각', unit: '°', digits: 2, field: 'finalAngleDeg' },
  TOTAL_TIME: { label: '전체 체결 시간', unit: 's', digits: 2, field: 'totalTimeSec' }
}

/** 결측은 0이 아니라 '–' */
export const fixed = (value, digits) => (value === null || value === undefined ? EMPTY : value.toFixed(digits))

/** 측정값과 단위 */
export function measure(metric, value) {
  const { digits, unit } = METRICS[metric]
  const number = fixed(value, digits)
  return number === EMPTY ? number : `${number}${unit === '°' ? '' : ' '}${unit}`
}

export const metricNames = (metrics) => metrics.map((m) => METRICS[m].label).join(', ')

/** 목록에서 쓰는 짧은 작업 ID. 전체 값은 title로 함께 준다 */
export const shortId = (runId) => runId.slice(-8)

/** 가상 설비가 만든 제품 ID는 'P-' 뒤에 UUID가 붙어 길다. 앞 8자리만 보여 주고 전체 값은 title로 함께 준다 */
export const shortProduct = (productId) => productId.replace(/^(P-[0-9a-f]{8})-[0-9a-f-]{27}$/, '$1…')
