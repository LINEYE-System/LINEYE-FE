import { onScopeDispose, shallowReactive, watch } from 'vue'

// 갱신 주기는 설계 문서에서 아직 정해지지 않았다(D11). 정해지면 여기만 바꾼다
export const POLL = { live: 5_000, list: 15_000, progress: 2_000 }

/**
 * 처음 한 번 부르고 interval마다 다시 부른다.
 * - 실패해도 마지막 정상 데이터와 받은 시각을 남긴다
 * - source가 바뀌면 바로 다시 부르고, 늦게 도착한 이전 응답은 버린다. 이때 실패하면 앞 조건의 결과는 지운다
 * - 탭이 가려지면 쉬고, 다시 보이면 바로 갱신한다
 */
export function usePolling(load, { interval = 0, source } = {}) {
  const state = shallowReactive({ data: null, error: null, loading: true, updatedAt: null, interval, reload })
  let turn = 0
  let timer

  async function reload({ quiet = false, changed = false } = {}) {
    const mine = ++turn
    clearTimeout(timer)
    if (!quiet) state.loading = true
    try {
      const data = await load()
      if (mine !== turn) return
      Object.assign(state, { data, error: null, updatedAt: Date.now() })
    } catch (error) {
      if (mine !== turn) return
      state.error = error
      if (changed) Object.assign(state, { data: null, updatedAt: null })
    }
    state.loading = false
    if (interval && !document.hidden) timer = setTimeout(reload, interval, { quiet: true })
  }

  const onVisibility = () => {
    if (document.hidden) clearTimeout(timer)
    else if (interval) reload({ quiet: true })
  }
  document.addEventListener('visibilitychange', onVisibility)
  if (source) watch(source, () => reload({ changed: true }), { deep: true })
  onScopeDispose(() => {
    turn++
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', onVisibility)
  })
  reload()
  return state
}
