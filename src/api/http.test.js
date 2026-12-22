import { beforeEach, describe, expect, it, vi } from 'vitest'

const json = (status, body) => new Response(JSON.stringify(body), { status })
const jwt = (sub, no) => `header.${btoa(JSON.stringify({ sub, no }))}.sign`
const OLD = jwt('1', 1)
const NEW = jwt('1', 2)
const expired = () => json(401, { code: 'UNAUTHENTICATED', message: '로그인이 필요합니다.' })

let http
let onExpired
beforeEach(async () => {
  vi.resetModules()
  http = await import('./http')
  onExpired = vi.fn()
  http.onSessionExpired(onExpired)
  http.setAccessToken(OLD)
})

/** 서버 흉내: 새 토큰만 통과시키고, 재발급은 refresh가 정한 대로 답한다 */
function server(refresh) {
  const fetch = vi.fn(async (url, { headers }) => {
    if (url === '/api/v1/auth/refresh') return refresh()
    return headers.Authorization === `Bearer ${NEW}` ? json(200, { url }) : expired()
  })
  vi.stubGlobal('fetch', fetch)
  return { refreshes: () => fetch.mock.calls.filter(([url]) => url.endsWith('/refresh')).length }
}

describe('request', () => {
  it('재발급 요청은 페이지가 바뀌어도 끊기지 않게 보낸다', async () => {
    const fetch = vi.fn(async () => json(200, { accessToken: NEW }))
    vi.stubGlobal('fetch', fetch)
    await http.refreshAccessToken()
    expect(fetch.mock.calls[0][1].keepalive).toBe(true)
  })

  it('만료된 토큰으로 동시에 보낸 요청은 재발급을 한 번만 하고 모두 다시 보낸다', async () => {
    const { refreshes } = server(async () => json(200, { accessToken: NEW }))
    const results = await Promise.all(['/alerts', '/products', '/me'].map((path) => http.request('GET', path)))
    expect(results.map((r) => r.url)).toEqual(['/api/v1/alerts', '/api/v1/products', '/api/v1/me'])
    expect(refreshes()).toBe(1)
    expect(onExpired).not.toHaveBeenCalled()
  })

  it('재발급까지 401이면 세션이 끝났다고 알린다', async () => {
    server(async () => expired())
    await expect(http.request('GET', '/alerts')).rejects.toMatchObject({ status: 401 })
    expect(onExpired).toHaveBeenCalledOnce()
  })

  it('다른 탭에서 계정을 바꿨으면 그 계정의 토큰으로 요청을 다시 보내지 않는다', async () => {
    server(async () => json(200, { accessToken: jwt('3', 1) }))
    await expect(http.request('GET', '/alerts')).rejects.toMatchObject({ status: 401 })
    expect(onExpired).toHaveBeenCalledWith('ACCOUNT_CHANGED')
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('네트워크가 끊겨 재발급하지 못했을 때는 로그아웃시키지 않는다', async () => {
    server(async () => {
      throw new TypeError('Failed to fetch')
    })
    await expect(http.request('GET', '/alerts')).rejects.toMatchObject({ status: 0, code: 'NETWORK' })
    expect(onExpired).not.toHaveBeenCalled()
  })

  it('로그인 실패(401)는 재발급하지 않고 서버의 문장을 그대로 넘긴다', async () => {
    const { refreshes } = server(async () => json(200, { accessToken: NEW }))
    await expect(http.request('POST', '/auth/login', { body: {} })).rejects.toMatchObject({ message: '로그인이 필요합니다.' })
    expect(refreshes()).toBe(0)
  })

  it('프록시가 대신 답한 502는 서버에 연결하지 못했다고 알린다', async () => {
    vi.stubGlobal('fetch', async () => new Response('Bad Gateway', { status: 502 }))
    await expect(http.request('GET', '/me')).rejects.toMatchObject({ status: 502, message: expect.stringContaining('서버에 연결할 수 없습니다') })
  })

  it('입력 오류는 칸 이름으로 찾을 수 있고, 빈 조건은 주소에서 뺀다', async () => {
    const fetch = vi.fn(async () => json(400, { code: 'INVALID_INPUT', message: '입력 확인', fieldErrors: [{ field: 'bucket', message: '7일까지' }] }))
    vi.stubGlobal('fetch', fetch)
    const error = await http.request('GET', '/statistics', { query: { bucket: 'HOUR', machineId: '', page: 0 } }).catch((e) => e)
    expect(error.field('bucket')).toBe('7일까지')
    expect(error.reason).toBe('7일까지')
    expect(fetch.mock.calls[0][0]).toBe('/api/v1/statistics?bucket=HOUR&page=0')
  })
})
