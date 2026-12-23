import { describe, expect, it } from 'vitest'
import { commandBlocker, isConnected } from './machine'

const NOW = new Date('2026-12-23T10:00:00+09:00').getTime()

describe('설비 연결', () => {
  it('30초 안에 통신한 적이 있어야 연결된 것으로 본다', () => {
    expect(isConnected({ lastSeenAt: '2026-12-23T09:59:40+09:00' }, NOW)).toBe(true)
    expect(isConnected({ lastSeenAt: '2026-12-23T09:59:29+09:00' }, NOW)).toBe(false)
    expect(isConnected({ lastSeenAt: null }, NOW)).toBe(false)
  })
})

describe('설비 명령', () => {
  const allowed = (command, context) =>
    ['STOPPED', 'RUNNING', 'TEST_RUNNING', 'FAULT_STOPPED'].filter((reportedState) => !commandBlocker(command, { reportedState }, context))

  it('정지한 설비만 가동하고, 가동 중인 설비만 중단한다', () => {
    expect(allowed('START')).toEqual(['STOPPED'])
    expect(allowed('STOP')).toEqual(['RUNNING', 'TEST_RUNNING'])
  })

  it('시험 가동은 이상 정지한 설비의 조치 보고가 승인된 뒤에만 한다', () => {
    expect(allowed('TEST')).toEqual([])
    expect(allowed('TEST', { incident: { status: 'SUBMITTED' } })).toEqual([])
    expect(allowed('TEST', { incident: { status: 'REVIEWED' } })).toEqual(['FAULT_STOPPED'])
  })

  it('재가동은 통과한 시험 가동이 있을 때만 한다', () => {
    expect(allowed('RESUME', { incident: { status: 'REVIEWED' } })).toEqual([])
    expect(allowed('RESUME', { passed: true })).toEqual(['STOPPED', 'FAULT_STOPPED'])
  })
})
