import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ machine: vi.fn(), sendCommand: vi.fn() }))
vi.mock('@/api', () => ({ api }))
vi.mock('./useSession', () => ({ session: { user: { id: '3' } } }))

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('sessionStorage', { getItem: () => null, setItem: () => {} })
})
afterEach(() => vi.useRealTimers())

it('설비가 응답하면 한 번만 알리고, 화면을 다시 열어도 끝난 명령은 다시 알리지 않는다', async () => {
  const { useCommands } = await import('./useCommands')
  const { toasts } = await import('./useToast')
  api.sendCommand.mockResolvedValue({ commandId: '21', status: 'PENDING' })
  api.machine.mockResolvedValue({ version: 4, reportedState: 'STOPPED' })

  const { pending, history, send } = useCommands('M03')
  await send({ command: 'START', reason: '생산 시작', version: 4 })
  await vi.advanceTimersByTimeAsync(4_000)
  expect(pending.value).toMatchObject({ command: 'START' })
  expect(toasts).toHaveLength(0)

  api.machine.mockResolvedValue({ version: 5, reportedState: 'RUNNING' })
  await vi.advanceTimersByTimeAsync(2_000)
  expect(pending.value).toBeNull()
  expect(history.value[0]).toMatchObject({ status: 'APPLIED', reportedState: 'RUNNING' })

  useCommands('M03')
  expect(toasts.map((t) => t.message)).toEqual(['M03 가동 시작 명령이 적용되었습니다.'])
})
