// I-MR 관리도(A04)의 점을 화면에서 쓰는 모양으로 읽는다.

/** 신호는 명세에 true/false인데 같은 평가를 주는 체결 상세(A06)는 'ABNORMAL'로 준다. 어느 쪽이 와도 읽는다 */
const isOut = (signal) => signal === true || signal === 'ABNORMAL'

export const readPoints = (points) => points.map((point) => ({ ...point, iOut: isOut(point.iSignal), mrOut: isOut(point.mrSignal) }))

/** 점 하나의 평가. 기준이 없거나 측정값이 없으면 정상으로 쓰지 않는다 */
export function verdict({ value, iOut, mrOut }, baseline) {
  if (iOut || mrOut) return [iOut && '측정값 이탈', mrOut && '이동범위 이탈'].filter(Boolean).join(', ')
  return baseline && value !== null ? '정상' : '미평가'
}
