/**
 * 관리도(A04)의 점 하나를 말로 옮긴다. 신호는 벗어나면 true, 아니면 false, 평가하지 못했으면 null이다.
 * 첫 작업은 비교할 앞 작업이 없어 mrSignal만 null이다. 이때는 측정값의 평가를 따른다.
 */
export function verdict({ iSignal, mrSignal }) {
  const out = [iSignal && '측정값 이탈', mrSignal && '이동범위 이탈'].filter(Boolean)
  if (out.length) return out.join(', ')
  return iSignal === null ? '미평가' : '정상'
}
