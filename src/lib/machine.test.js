import { describe, expect, it } from 'vitest'
import { isConnected } from './machine'

const NOW = new Date('2026-12-23T10:00:00+09:00').getTime()

describe('설비 연결', () => {
  it('30초 안에 통신한 적이 있어야 연결된 것으로 본다', () => {
    expect(isConnected({ lastSeenAt: '2026-12-23T09:59:40+09:00' }, NOW)).toBe(true)
    expect(isConnected({ lastSeenAt: '2026-12-23T09:59:29+09:00' }, NOW)).toBe(false)
    expect(isConnected({ lastSeenAt: null }, NOW)).toBe(false)
  })
})
