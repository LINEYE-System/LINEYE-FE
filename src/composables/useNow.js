import { onScopeDispose, ref } from 'vue'

const now = ref(Date.now())
let users = 0
let timer

/** 1초마다 바뀌는 현재 시각. 쓰는 곳이 없으면 멈춘다 */
export function useNow() {
  if (users++ === 0) {
    now.value = Date.now()
    timer = setInterval(() => (now.value = Date.now()), 1000)
  }
  onScopeDispose(() => {
    if (--users === 0) clearInterval(timer)
  })
  return now
}
