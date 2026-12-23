import { expect, it } from 'vitest'
import { readPoints, verdict } from './spc'

const baseline = { cl: 1.4, ucl: 1.42, lcl: 1.38, mrUcl: 0.0246 }
const read = (point) => verdict(readPoints([{ value: 1.4, mr: 0.01, iSignal: false, mrSignal: false, ...point }])[0], baseline)

it('신호가 true로 오든 ABNORMAL로 오든 관리한계를 벗어난 것으로 읽는다', () => {
  expect(read()).toBe('정상')
  expect(read({ iSignal: true })).toBe('측정값 이탈')
  expect(read({ iSignal: 'ABNORMAL', mrSignal: 'ABNORMAL' })).toBe('측정값 이탈, 이동범위 이탈')
  expect(read({ iSignal: 'NORMAL', mrSignal: 'NOT_EVALUATED' })).toBe('정상')
})

it('첫 작업처럼 이동범위만 없으면 정상이고, 측정값이나 기준이 없으면 미평가다', () => {
  expect(read({ mr: null, mrSignal: null })).toBe('정상')
  expect(read({ value: null, mr: null, iSignal: null, mrSignal: null })).toBe('미평가')
  expect(verdict({ value: 1.4, iOut: false, mrOut: false }, null)).toBe('미평가')
})
