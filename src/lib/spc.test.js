import { expect, it } from 'vitest'
import { verdict } from './spc'

it('벗어난 신호를 모두 적고, 없으면 정상이다', () => {
  expect(verdict({ iSignal: false, mrSignal: false })).toBe('정상')
  expect(verdict({ iSignal: true, mrSignal: false })).toBe('측정값 이탈')
  expect(verdict({ iSignal: false, mrSignal: true })).toBe('이동범위 이탈')
  expect(verdict({ iSignal: true, mrSignal: true })).toBe('측정값 이탈, 이동범위 이탈')
})

it('첫 작업처럼 이동범위만 평가하지 못했으면 정상이고, 측정값을 평가하지 못했으면 미평가다', () => {
  expect(verdict({ iSignal: false, mrSignal: null })).toBe('정상')
  expect(verdict({ iSignal: null, mrSignal: null })).toBe('미평가')
})
