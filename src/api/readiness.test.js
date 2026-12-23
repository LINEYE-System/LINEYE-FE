import { expect, it, vi } from 'vitest'
import { ApiError } from './http'
import { whenReady } from './readiness'

const notFound = (message) => new ApiError({ status: 404, code: 'NOT_FOUND', message })
const absent = () => vi.fn().mockRejectedValue(notFound('대상을 찾을 수 없습니다.'))

it('대상은 있는데 404면 아직 없는 API로 보고, 그 설비에는 다시 부르지 않는다', async () => {
  const call = absent()
  await expect(whenReady('관리도 API', 'M01', call, async () => ({}))).rejects.toMatchObject({ code: 'NOT_READY' })
  await expect(whenReady('관리도 API', 'M01', call, async () => ({}))).rejects.toMatchObject({ code: 'NOT_READY' })
  expect(call).toHaveBeenCalledTimes(1)
  await expect(whenReady('관리도 API', 'M02', async () => 'ok', async () => ({}))).resolves.toBe('ok')
})

it('대상이 없으면 그 이유를 그대로 알리고, API가 없는 것으로 기억하지 않는다', async () => {
  await expect(whenReady('시험 API', 'M01', absent(), () => Promise.reject(notFound('등록되지 않은 설비입니다.')))).rejects.toMatchObject({ message: '등록되지 않은 설비입니다.' })
  await expect(whenReady('시험 API', 'M01', async () => 'ok', async () => ({}))).resolves.toBe('ok')
})

it('404가 아닌 오류는 바꾸지 않는다', async () => {
  const down = new ApiError({ status: 0, code: 'NETWORK', message: '서버에 연결할 수 없습니다.' })
  await expect(whenReady('통계 API', 'M01', () => Promise.reject(down), async () => ({}))).rejects.toBe(down)
})
