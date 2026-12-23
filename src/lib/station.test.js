import { describe, expect, it } from 'vitest'
import { alertSpot, describeStation, spotText } from './station'

const incident = { status: 'IN_PROGRESS', alertTypes: ['SPC'] }
const describeAs = (reportedState, context) => describeStation({ reportedState }, { connected: true, ...context })

describe('설비 상태', () => {
  it('연결이 끊긴 설비는 마지막 상태가 가동이어도 도는 것처럼 보이지 않는다', () => {
    expect(describeAs('RUNNING')).toMatchObject({ text: '가동', lamp: 'ok', working: true, step: -1 })
    expect(describeAs('RUNNING', { connected: false })).toMatchObject({ text: '연결 끊김', lamp: null, working: false, side: null })
    expect(describeAs('STOPPED')).toMatchObject({ text: '정지', lamp: null, working: false })
  })

  it('서버가 체결 단계를 주면 가동 중일 때만 몇 단계인지 보여 준다', () => {
    const at = (reportedState, context) => describeStation({ reportedState, currentStage: 'Pre-tightening' }, { connected: true, ...context })
    const done = { leftResult: 'OK', rightResult: 'OK' }
    expect(at('RUNNING', { product: done })).toMatchObject({ text: '가동, 예비 체결', step: 2, side: 'L', marks: { L: null, R: null } })
    expect(at('RUNNING', { product: { ...done, rightResult: null } })).toMatchObject({ step: 2, side: 'R', marks: { L: 'OK', R: null } })
    expect(at('TEST_RUNNING', { product: done })).toMatchObject({ text: '시험 가동, 예비 체결', step: -1, side: null })
    expect(at('FAULT_STOPPED')).toMatchObject({ text: '이상 정지', step: -1 })
    expect(at('RUNNING', { connected: false })).toMatchObject({ text: '연결 끊김', step: -1 })
  })

  it('마지막 제품의 좌우 결과를 보여 주고, 좌측만 끝난 채 가동 중이면 우측 차례다', () => {
    const product = { leftResult: 'OK', rightResult: null }
    expect(describeAs('RUNNING', { product })).toMatchObject({ side: 'R', marks: { L: 'OK', R: null } })
    expect(describeAs('RUNNING', { product: { leftResult: 'OK', rightResult: 'NOK' } })).toMatchObject({ side: null, marks: { L: 'OK', R: 'NOK' } })
    expect(describeAs('STOPPED', { product }).side).toBeNull()
    expect(describeAs('TEST_RUNNING', { product }).side).toBeNull() // 제품 목록에는 시험 제품이 없다
    expect(describeAs('RUNNING').marks).toBeNull()
  })
})

describe('이상이 난 자리', () => {
  const detail = {
    alerts: [
      { runId: 'a', type: 'SPC', metrics: ['FINAL_ANGLE'], occurredAt: 1 },
      { runId: 'b', type: 'NOK', metrics: [], occurredAt: 2 },
      { runId: 'b', type: 'SPC', metrics: ['FINAL_TORQUE', 'TOTAL_TIME'], occurredAt: 2 }
    ],
    runs: [
      { runId: 'a', position: 'L', productId: 'P-1' },
      { runId: 'b', position: 'R', productId: 'P-2' }
    ]
  }

  it('마지막 작업의 경보를 묶어 좌우, 제품, 지표를 알려 준다', () => {
    const spot = alertSpot(detail)
    expect(spot).toMatchObject({ side: 'R', productId: 'P-2', types: ['NOK', 'SPC'], metrics: ['FINAL_TORQUE', 'TOTAL_TIME'], stage: null, counts: { L: 1, R: 2 } })
    expect(spotText(spot)).toBe('우측 NOK')
  })

  it('체결 상세가 있으면 실패한 단계까지 알려 준다', () => {
    const spot = alertSpot(detail, { steps: [{ name: 'Finding', result: 'OK' }, { name: 'Pre-tightening', result: 'NOK' }] })
    expect(spotText(spot)).toBe('우측 예비 체결 NOK')
    expect(describeAs('FAULT_STOPPED', { incident, spot }).fault).toEqual({ side: 'R', tone: 'bad', step: 2 })
  })

  it('SPC 경보는 벗어난 지표를 쓰고 주의색이다', () => {
    const spot = alertSpot({ alerts: detail.alerts.slice(0, 1), runs: detail.runs })
    expect(spotText(spot)).toBe('좌측 SPC 이상')
    expect(spotText(spot, { detail: true })).toBe('좌측 최종 회전각 SPC 이상')
    expect(describeAs('RUNNING', { incident, spot }).fault).toEqual({ side: 'L', tone: 'warn', step: -1 })
  })

  it('자리를 아직 못 읽었으면 목록의 경보 유형만으로 색을 정한다', () => {
    expect(describeAs('RUNNING', { incident: { ...incident, alertTypes: ['NOK', 'SPC'] } }).fault).toEqual({ side: null, tone: 'bad', step: -1 })
  })
})
