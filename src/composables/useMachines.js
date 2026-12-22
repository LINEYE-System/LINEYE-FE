import { shallowRef } from 'vue'
import { api } from '@/api'
import { MACHINE_IDS } from '@/lib/labels'
import { POLL, usePolling } from './usePolling'

const machines = shallowRef({}) // 설비를 바꿔 봐도 남겨 두어 표시등이 깜빡이지 않는다

/** 설비 8대의 상태, { M01: 설비, … }. 한 번에 주는 API(A02)가 없어 하나씩 묻는다. 받지 못한 설비는 빠진다 */
export function useMachines() {
  usePolling(
    async () => {
      const answers = await Promise.allSettled(MACHINE_IDS.map((id) => api.machine(id)))
      machines.value = Object.fromEntries(answers.filter((a) => a.value).map(({ value }) => [value.id, value]))
    },
    { interval: POLL.list }
  )
  return machines
}
