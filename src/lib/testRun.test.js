import { expect, it } from 'vitest'
import { testChecks } from './testRun'

const counts = { targetCount: 10, completedCount: 10, okCount: 10, spcAbnormalCount: 0, unevaluatedCount: 0, checks: [] }
const results = (test) => testChecks({ ...counts, ...test }).map((check) => check.passed)

it('서버가 준 조건이 있으면 그대로 쓴다', () => {
  const checks = [{ name: '설비 정지 확인', passed: true, detail: '이상 정지 보고' }]
  expect(testChecks({ ...counts, checks })).toBe(checks)
})

it('조건이 비어 있으면 건수로 만들고, 시험 중에는 이미 어긋난 것만 실패로 쓴다', () => {
  expect(results({ status: 'PASSED' })).toEqual([true, true, true, true])
  expect(results({ status: 'FAILED', okCount: 9, spcAbnormalCount: 2 })).toEqual([true, false, false, true])
  expect(results({ status: 'RUNNING', completedCount: 4, okCount: 4 })).toEqual([null, null, null, null])
  expect(results({ status: 'RUNNING', completedCount: 4, okCount: 3 })).toEqual([null, false, null, null])
  expect(results({ status: 'CANCELLED', completedCount: 4, okCount: 4 })).toEqual([false, null, null, null])
})
