// 모든 요청이 지나가는 곳. 액세스 토큰은 이 모듈의 메모리에만 두고,
// 401을 받으면 리프레시 쿠키로 한 번 재발급받아 같은 요청을 다시 보낸다.
const BASE = '/api/v1'
const TIMEOUT_MS = 15_000

let accessToken = null
let refreshing = null
let handleExpired = () => {}

export class ApiError extends Error {
  constructor({ status, code, message, fieldErrors }) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors ?? []
  }

  field(name) {
    return this.fieldErrors.find((e) => e.field === name)?.message
  }

  /** 입력 칸이 없는 곳에 한 줄로 보여 줄 이유. 칸별 오류가 있으면 그쪽이 더 자세하다 */
  get reason() {
    return this.fieldErrors[0]?.message ?? this.message
  }
}

export const setAccessToken = (token) => {
  accessToken = token
}
export const onSessionExpired = (handler) => {
  handleExpired = handler
}

function toQuery(query = {}) {
  const entries = Object.entries(query).filter(([, value]) => value !== undefined && value !== null && value !== '')
  return entries.length ? `?${new URLSearchParams(entries)}` : ''
}

/** 백엔드는 오류도 항상 JSON으로 준다. JSON 없는 5xx는 백엔드에 닿지 못해 앞단 프록시가 대신 답한 것이다 */
const messageWithoutBody = (status) =>
  status >= 500
    ? `서버에 연결할 수 없습니다. 서버가 켜져 있는지 확인하세요. (HTTP ${status})`
    : `요청을 처리하지 못했습니다. (HTTP ${status})`

async function send(method, path, { query, body, timeout = TIMEOUT_MS, keepalive } = {}) {
  const headers = {}
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  if (body) headers['Content-Type'] = 'application/json'

  let response
  try {
    response = await fetch(`${BASE}${path}${toQuery(query)}`, {
      method,
      headers,
      body: body && JSON.stringify(body),
      keepalive,
      signal: AbortSignal.timeout(timeout)
    })
  } catch (cause) {
    const slow = cause.name === 'TimeoutError'
    throw new ApiError({
      status: 0,
      code: slow ? 'TIMEOUT' : 'NETWORK',
      message: slow ? '서버 응답이 늦습니다. 잠시 뒤 다시 시도하세요.' : '서버에 연결할 수 없습니다. 네트워크를 확인하세요.'
    })
  }
  if (response.status === 204) return null
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError({
      status: response.status,
      code: data?.code ?? 'UNKNOWN',
      message: data?.message ?? messageWithoutBody(response.status),
      fieldErrors: data?.fieldErrors
    })
  }
  return data
}

/** 토큰(JWT)의 주인. 서버가 sub에 회원 ID를 넣는다 */
const ownerOf = (token) => JSON.parse(atob(token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/'))).sub

/**
 * 리프레시 토큰은 쓸 때마다 바뀐다. 여러 요청과 여러 탭이 동시에 재발급하지 않도록 한 줄로 세운다.
 * keepalive는 응답이 오기 전에 새로고침해도 요청을 끊지 않는다. 끊기면 새 쿠키를 못 받아 로그인이 풀린다.
 * 쿠키는 탭끼리 같이 쓴다. 다른 탭에서 계정을 바꿨으면 그 토큰을 쓰지 않는다. 쓰면 남의 이름으로 기록된다.
 */
export function refreshAccessToken() {
  const run = async () => {
    const { accessToken: fresh } = await send('POST', '/auth/refresh', { keepalive: true })
    if (accessToken && ownerOf(fresh) !== ownerOf(accessToken)) {
      throw new ApiError({ status: 401, code: 'ACCOUNT_CHANGED', message: '이 브라우저에서 다른 계정으로 로그인했습니다.' })
    }
    accessToken = fresh
  }
  refreshing ??= (globalThis.navigator?.locks ? navigator.locks.request('lineye-refresh', run) : run()).finally(() => {
    refreshing = null
  })
  return refreshing
}

export async function request(method, path, options) {
  try {
    return await send(method, path, options)
  } catch (error) {
    if (error.status !== 401 || path.startsWith('/auth/')) throw error
  }
  try {
    await refreshAccessToken()
  } catch (error) {
    if (error.status === 401) {
      accessToken = null
      handleExpired(error.code)
    }
    throw error
  }
  return send(method, path, options)
}
