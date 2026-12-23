import { shallowReactive, watch } from 'vue'
import { api } from '@/api'
import { alertSpot } from '@/lib/station'

/** 대응 건 목록에는 경보가 난 자리가 없다. 상세에서 읽어 두고 새 경보가 왔을 때만 다시 읽는다 */
export function useAlertSpots(incidents) {
  const spots = shallowReactive({})

  async function read({ id, lastAt }) {
    const detail = await api.incident(id)
    const last = detail.runs.find((run) => run.runId === detail.alerts.at(-1)?.runId)
    const run = last?.result === 'NOK' ? await api.run(last.runId) : null // 어느 단계에서 실패했는지는 체결 상세에 있다
    const spot = alertSpot(detail, run)
    spots[id] = spot && { ...spot, lastAt }
  }

  watch(
    incidents,
    (items) => {
      for (const incident of items) {
        if (spots[incident.id]?.lastAt !== incident.lastAt) read(incident).catch(() => {}) // 다음 갱신 때 다시 읽는다
      }
    },
    { immediate: true }
  )
  return spots
}
