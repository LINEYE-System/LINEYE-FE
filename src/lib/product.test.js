import { describe, expect, it } from 'vitest'
import { approveBlock, scrapBlock } from './product'

const product = (status, leftResult = 'OK', rightResult = 'OK') => ({ status, leftResult, rightResult })

describe('제품 판단 조건', () => {
  it('승인은 승인 가능한 제품이거나, 보류 중이고 최근 검사가 적합일 때만 된다', () => {
    expect(approveBlock(product('READY'), null)).toBe('')
    expect(approveBlock(product('HOLD'), 'PASS')).toBe('')
    expect(approveBlock(product('HOLD'), null)).not.toBe('')
    expect(approveBlock(product('HOLD'), 'FAIL')).not.toBe('')
  })

  it('좌우 체결이 모두 들어왔어도 평가 전이면 승인할 수 없다', () => {
    expect(approveBlock(product('WAITING'), null)).toContain('SPC 평가')
    expect(approveBlock(product('HOLD', 'NOK', null), 'PASS')).toContain('좌우 체결')
  })

  it('폐기는 보류 중이고 최근 검사가 부적합일 때만 된다', () => {
    expect(scrapBlock(product('HOLD'), 'FAIL')).toBe('')
    expect(scrapBlock(product('HOLD'), 'PASS')).not.toBe('')
    expect(scrapBlock(product('READY'), 'FAIL')).not.toBe('')
  })
})
