import { computed, shallowRef } from 'vue'
import { api } from '@/api'
import { MACHINE_IDS } from '@/lib/labels'
import { isConnected } from '@/lib/machine'
import { useNow } from './useNow'
import { POLL, usePolling } from './usePolling'

const machines = shallowRef([]) // 화면을 옮겨도 남겨 두어 표시등이 깜빡이지 않는다

/** 전체 설비가 마지막으로 보고한 상태. 설비 번호순이다 */
export function useMachines({ interval = POLL.list } = {}) {
  const state = usePolling(async () => (machines.value = await api.machines()), { interval })
  return { machines, state }
}

/** 고를 수 있는 설비 번호 */
export const machineIds = computed(() => (machines.value.length ? machines.value.map((m) => m.id) : MACHINE_IDS))

/** 지금 연결된 설비 번호. 1초마다 확인하지만, 이은 글자가 같으면 새 배열을 만들지 않아 화면을 다시 그리지 않는다 */
export function useOnlineIds() {
  const now = useNow()
  const joined = computed(() => machines.value.filter((m) => isConnected(m, now.value)).map((m) => m.id).join())
  return computed(() => joined.value.split(','))
}
