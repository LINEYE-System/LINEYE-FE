import { describe, expect, it } from 'vitest'
import { measure, percent, shortProduct } from './format'

describe('숫자와 번호 표기', () => {
  it('값이 없거나 분모가 0이면 0이 아니라 –로 쓴다', () => {
    expect(measure('FINAL_TORQUE', null)).toBe('–')
    expect(percent(null)).toBe('–')
    expect(percent(0)).toBe('0.00%')
  })

  it('가상 설비가 만든 긴 제품 ID만 줄인다', () => {
    expect(shortProduct('P-5582e1cf-b7a3-4233-ba2f-fdb89872707d')).toBe('P-5582e1cf…')
    expect(shortProduct('P-SEED-001')).toBe('P-SEED-001')
  })
})
