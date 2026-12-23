import { describe, expect, it } from 'vitest'
import { isMyTurn, progress } from './incident'

const incident = { status: 'REVIEWED', assigneeId: '1', assigneeName: '이서준', lastAt: '2026-12-22T10:00:00+09:00' }
const at = (time) => `2026-12-22T${time}:00+09:00`
const step = (key, input) => progress({ incident, productionDecisions: [], tests: [], heldCount: 0, ...input }).find((s) => s.key === key)

describe('대응 건 진행 단계', () => {
  it('마지막 경보 뒤의 생산 지속 판단과 시험 가동 통과만 설비 확인으로 인정한다', () => {
    const decided = (decidedAt) => step('recover', { productionDecisions: [{ decidedAt }] })
    expect(decided(at('09:59'))).toMatchObject({ done: false, detail: '시험·지속 판단 전' })
    expect(decided(at('10:30'))).toMatchObject({ done: true, detail: '생산 지속 판단' })

    const tested = (status, endedAt) => step('recover', { tests: [{ status, endedAt }] })
    expect(tested('PASSED', at('09:59')).done).toBe(false)
    expect(tested('FAILED', at('10:30')).done).toBe(false)
    expect(tested('RUNNING', null).done).toBe(false)
    expect(tested('PASSED', at('10:30'))).toMatchObject({ done: true, detail: '시험 가동 통과' })
  })

  it('시험 가동 목록을 받지 못했으면 시험을 안 했다고 쓰지 않는다', () => {
    expect(step('recover', { tests: null })).toMatchObject({ done: false, detail: '시험 결과 모름' })
  })

  it('보류 제품이 남아 있으면 제품 처리가 끝나지 않는다', () => {
    expect(step('products', { heldCount: 2 })).toMatchObject({ done: false, detail: '보류 2개 남음' })
  })

  it('생산 담당자는 미접수 건과 본인이 맡은 건만 차례로 센다', () => {
    const turn = (status, user) => isMyTurn({ ...incident, status }, user)
    const me = { id: '1', role: 'PRODUCTION' }
    const other = { id: '2', role: 'PRODUCTION' }
    const quality = { id: '3', role: 'QUALITY' }
    expect([turn('NEW', other), turn('IN_PROGRESS', me), turn('IN_PROGRESS', other), turn('IN_PROGRESS', quality)]).toEqual([true, true, false, false])
    expect([turn('SUBMITTED', quality), turn('SUBMITTED', me), turn('CLOSED', quality)]).toEqual([true, false, false])
  })
})
