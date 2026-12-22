import { describe, expect, it } from 'vitest'
import { addDays, compactTime, dayCount, fullTime, today, toPeriod } from './time'

describe('한국 시간', () => {
  it('UTC로는 전날이어도 한국 날짜로 센다', () => {
    expect(today(Date.parse('2026-12-21T15:30:00Z'))).toBe('2026-12-22')
    expect(fullTime('2026-12-31T15:00:05Z')).toBe('2027.01.01 00:00:05')
  })

  it('고른 날짜의 끝을 포함하도록 다음 날 자정까지를 구간으로 보낸다', () => {
    expect(toPeriod('2026-12-25', '2026-12-31')).toEqual({ from: '2026-12-25T00:00:00+09:00', to: '2027-01-01T00:00:00+09:00' })
    expect(toPeriod('', '')).toEqual({ from: undefined, to: undefined })
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('일수는 양 끝을 포함하고, 날짜가 비면 비교가 모두 거짓이 된다', () => {
    expect(dayCount('2026-12-25', '2026-12-31')).toBe(7)
    expect(dayCount('', '2026-12-31') > 7).toBe(false)
  })

  it('좁은 표의 시각은 오늘이면 초까지, 지난 날이면 날짜와 분까지 쓴다', () => {
    const now = Date.parse('2026-12-23T10:00:00+09:00')
    expect(compactTime('2026-12-23T00:00:05+09:00', now)).toBe('00:00:05')
    expect(compactTime('2026-12-22T23:59:59+09:00', now)).toBe('12.22 23:59')
  })
})
