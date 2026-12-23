// 이 브라우저 탭에서 보낸 설비 명령과 그 결과.
// 명령 목록을 주는 API는 없어서, 보낸 명령을 탭에 보관하고 하나씩 결과(A37)를 묻는다.
import { computed, reactive, watch } from 'vue'
import { api } from '@/api'
import { COMMAND } from '@/lib/labels'
import { POLL } from './usePolling'
import { session } from './useSession'
import { toast } from './useToast'

const KEY = 'lineye-commands'
const LIMIT = 30
const list = reactive(JSON.parse(sessionStorage.getItem(KEY) ?? '[]').filter(({ command }) => COMMAND[command])) // 없어진 명령의 기록은 버린다
watch(list, () => sessionStorage.setItem(KEY, JSON.stringify(list)), { deep: true })

const following = new Set()
const pause = (ms) => new Promise((done) => setTimeout(done, ms))

/** 결과가 나올 때까지 묻는다. 연결이 끊긴 설비는 언제 답할지 몰라 1분 뒤부터는 뜸하게 묻는다 */
async function follow(entry) {
  if (entry.status !== 'PENDING' || following.has(entry.commandId)) return
  following.add(entry.commandId)
  while (list.includes(entry) && entry.status === 'PENDING' && session.user?.id === entry.requestedBy) {
    await check(entry)
    if (entry.status !== 'PENDING') announce(entry)
    else await pause(Date.now() - new Date(entry.requestedAt) < 60_000 ? POLL.progress : POLL.list)
  }
  following.delete(entry.commandId)
}

async function check(entry) {
  try {
    const { status, ackAt, reportedState, failureReason } = await api.command(entry.machineId, entry.commandId)
    Object.assign(entry, { status, ackAt, reportedState, failureReason })
  } catch (error) {
    // 서버에 없는 명령은 기록에서 뺀다(개발 DB를 초기화하면 생긴다). 그 밖의 오류면 다음에 다시 묻는다
    if (error.status === 404) list.splice(list.indexOf(entry), 1)
  }
}

function announce({ machineId, command, status, failureReason }) {
  const name = `${machineId} ${COMMAND[command].label} 명령`
  if (status === 'APPLIED') toast(`${name}이 적용되었습니다.`)
  if (status === 'FAILED') toast(`설비가 ${name}을 적용하지 않았습니다. ${failureReason ?? ''}`, 'bad')
  if (status === 'TIMED_OUT') toast(`설비가 ${name}에 제때 답하지 않았습니다. 설비 상태를 확인하세요.`, 'warn')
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
