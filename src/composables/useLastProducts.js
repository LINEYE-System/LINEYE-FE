import { shallowRef } from 'vue'
import { api } from '@/api'
import { machineIds } from './useMachines'
import { POLL, usePolling } from './usePolling'

/** 설비마다 마지막으로 받은 제품, { M01: 제품, … }. 받은 적이 없으면 null이다 */
export function useLastProducts() {
  const products = shallowRef({})
  usePolling(
    async () => {
      const next = { ...products.value }
      const recent = await api.products({ size: 50 }) // 최신순이라 가동 중인 설비의 제품은 여기에 다 있다
      for (const product of recent.items.toReversed()) next[product.machineId] = product
      // 오래 쉰 설비의 제품은 최근 목록에 없다. 처음 한 번만 따로 묻는다
      const missing = machineIds.value.filter((id) => !(id in next))
      const pages = await Promise.all(missing.map((machineId) => api.products({ machineId, size: 1 })))
      missing.forEach((id, i) => (next[id] = pages[i].items[0] ?? null))
      products.value = next
    },
    { interval: POLL.live }
  )
  return products
}
