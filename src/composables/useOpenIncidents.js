import { computed, inject, provide } from 'vue'
import { api } from '@/api'
import { isMyTurn } from '@/lib/incident'
import { POLL, usePolling } from './usePolling'
import { session } from './useSession'

const KEY = Symbol('open-incidents')
const OPEN = ['NEW', 'REJECTED', 'IN_PROGRESS', 'SUBMITTED', 'REVIEWED']

/** 끝나지 않은 대응 건. 설비마다 하나뿐이라 전부 받아서 내 차례인 것을 앞에 둔다 */
export function provideOpenIncidents() {
  const state = usePolling(
    async () => {
      const pages = await Promise.all(OPEN.map((status) => api.incidents({ status, size: 100 })))
      return pages.flatMap((page) => page.items)
    },
    { interval: POLL.list }
  )
  const items = computed(() =>
    (state.data ?? []).toSorted(
      (a, b) => isMyTurn(b, session.user) - isMyTurn(a, session.user) || new Date(b.lastAt) - new Date(a.lastAt)
    )
  )
  const mine = computed(() => items.value.filter((incident) => isMyTurn(incident, session.user)))
  provide(KEY, { state, items, mine })
  return { mine }
}

export const useOpenIncidents = () => inject(KEY)
