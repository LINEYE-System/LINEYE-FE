import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ command: vi.fn(), sendCommand: vi.fn() }))
vi.mock('@/api', () => ({ api }))
vi.mock('./useSession', () => ({ session: { user: { id: '3' } } }))

const REQUEST = { command: 'START', reason: '생산 시작', version: 4 }
const PENDING = { status: 'PENDING', ackAt: null, reportedState: null, failureReason: null }
let useCommands
let toasts

beforeEach(async () => {
  vi.useFakeTimers()
  vi.resetModules()
  vi.stubGlobal('sessionStorage', { getItem: () => null, setItem: () => {} })
  api.sendCommand.mockResolvedValue({ commandId: '21', status: 'PENDING' })
  api.command.mockResolvedValue(PENDING)
  ;({ useCommands } = await import('./useCommands'))
  ;({ toasts } = await import('./useToast'))
})
afterEach(() => vi.useRealTimers())

it('설비가 응답하면 한 번만 알리고, 화면을 다시 열어도 끝난 명령은 다시 알리지 않는다', async () => {
  const { pending, history, send } = useCommands('M03')
  await send(REQUEST)
  await vi.advanceTimersByTimeAsync(4_000)
  expect(pending.value).toMatchObject({ command: 'START' })
  expect(toasts).toHaveLength(0)

  api.command.mockResolvedValue({ status: 'APPLIED', ackAt: '2026-12-23T10:00:05+09:00', reportedState: 'RUNNING', failureReason: null })
  await vi.advanceTimersByTimeAsync(2_000)
  expect(pending.value).toBeNull()
  expect(history.value[0]).toMatchObject({ status: 'APPLIED', reportedState: 'RUNNING' })

  useCommands('M03')
  await vi.advanceTimersByTimeAsync(2_000)
  expect(toasts.map((t) => t.message)).toEqual(['M03 가동 시작 명령이 적용되었습니다.'])
})

it('설비가 거절하면 설비가 보낸 이유를 같이 알린다', async () => {
  api.command.mockResolvedValue({ status: 'FAILED', ackAt: '2026-12-23T10:00:05+09:00', reportedState: 'RUNNING', failureReason: '이미 가동 중인 설비입니다.' })
  const { pending, send } = useCommands('M03')
  await send(REQUEST)
  await vi.advanceTimersByTimeAsync(0)
  expect(pending.value).toBeNull()
  expect(toasts[0]).toMatchObject({ tone: 'bad', message: '설비가 M03 가동 시작 명령을 적용하지 않았습니다. 이미 가동 중인 설비입니다.' })
})

it('잠깐 조회하지 못하면 다시 묻고, 서버에 없는 명령이면 더 기다리지 않는다', async () => {
  const { pending, history, send } = useCommands('M03')
  api.command.mockRejectedValue({ status: 0 })
  await send(REQUEST)
  await vi.advanceTimersByTimeAsync(4_000)
  expect(pending.value).not.toBeNull()

  api.command.mockRejectedValue({ status: 404 })
  await vi.advanceTimersByTimeAsync(2_000)
  expect(pending.value).toBeNull()
  expect(history.value).toHaveLength(0)
})
