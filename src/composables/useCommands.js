// 이 브라우저 탭에서 보낸 설비 명령과 그 결과.
// 명령을 조회하는 API(A37)가 없어서, 보낸 명령을 탭에 보관하고 설비 상태(A03)를 다시 물어 결과를 확인한다.
import { computed, reactive, watch } from 'vue'
import { api } from '@/api'
import { COMMAND, MACHINE_STATE } from '@/lib/labels'
import { commandResult } from '@/lib/machine'
import { POLL } from './usePolling'
import { session } from './useSession'
import { toast } from './useToast'

const KEY = 'lineye-commands'
const LIMIT = 30
const list = reactive(JSON.parse(sessionStorage.getItem(KEY) ?? '[]'))
watch(list, () => sessionStorage.setItem(KEY, JSON.stringify(list)), { deep: true })

const following = new Set()
const pause = (ms) => new Promise((done) => setTimeout(done, ms))

/** 결과가 나올 때까지 묻는다. 연결이 끊긴 설비는 언제 답할지 몰라 1분 뒤부터는 뜸하게 묻는다 */
async function follow(entry) {
  if (entry.status !== 'PENDING' || following.has(entry.commandId)) return
  following.add(entry.commandId)
  while (entry.status === 'PENDING') {
    await pause(Date.now() - new Date(entry.requestedAt) < 60_000 ? POLL.progress : POLL.list)
    if (session.user?.id !== entry.requestedBy) return following.delete(entry.commandId)
    const machine = await api.machine(entry.machineId).catch(() => null) // 이번에 못 받으면 다음에 다시 묻는다
    if (machine) entry.status = commandResult(entry, machine)
    if (entry.status !== 'PENDING') Object.assign(entry, { reportedState: machine.reportedState, reportedAt: machine.reportedAt })
  }
  following.delete(entry.commandId)
  announce(entry)
}

function announce({ machineId, command, status, reportedState }) {
  const name = `${machineId} ${COMMAND[command].label}`
  if (status === 'APPLIED') toast(`${name} 명령이 적용되었습니다.`)
  if (status === 'FAILED') toast(`설비가 ${name} 명령을 적용하지 않았습니다. 지금 상태는 ${MACHINE_STATE[reportedState].label}입니다.`, 'bad')
  if (status === 'UNKNOWN') toast(`${name} 명령의 결과를 알 수 없습니다. 설비 상태를 확인하세요.`, 'warn')
}

/** 한 설비의 명령 기록과 전송 */
export function useCommands(machineId) {
  const history = computed(() => list.filter((c) => c.machineId === machineId && c.requestedBy === session.user?.id))
  const pending = computed(() => history.value.find((c) => c.status === 'PENDING') ?? null)
  history.value.forEach(follow) // 새로고침하기 전에 보낸 명령도 이어서 확인한다

  async function send(body) {
    const sent = await api.sendCommand(machineId, body)
    list.unshift({ ...body, ...sent, machineId, requestedBy: session.user.id, requestedAt: new Date().toISOString() })
    list.splice(LIMIT)
    follow(list[0])
  }
  return { history, pending, send }
}
