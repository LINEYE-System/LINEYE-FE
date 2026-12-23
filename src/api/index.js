// 화면이 부르는 API 전부. 주석은 API 명세서의 ID
import { ApiError, request } from './http'
import { whenReady } from './readiness'

const AI_TIMEOUT_MS = 40_000 // 서버가 30초까지 기다리므로 그보다 길게 둔다

const get = (path, query) => request('GET', path, { query })
const post = (path, body, options) => request('POST', path, { body, ...options })

/** 목록 응답에 page와 size가 없는 API도 있어 요청한 값을 붙여 모양을 맞춘다 */
const getPage = async (path, query = {}) => ({ page: query.page ?? 0, size: query.size ?? 20, ...(await get(path, query)) })

const machinePath = (id, rest = '') => `/machines/${encodeURIComponent(id)}${rest}`

// BE에 아직 없는 API. 생기면 whenReady를 걷어 내고 다른 API처럼 바로 부른다
const SPC = 'SPC 관리도 API(A04)'
const TESTS = '시험 가동 API(A32, A38, A39)'

export const api = {
  signup: (body) => post('/auth/signup', body), // A26
  login: (body) => post('/auth/login', body), // A27
  logout: () => post('/auth/logout'), // A28
  me: () => get('/me'), // A29
  updateMe: (body) => request('PATCH', '/me', { body }), // A30
  deactivateMe: (body) => request('DELETE', '/me', { body }), // A31. 재발급 A43은 http.js

  machines: () => get('/machines').then((r) => r.machines), // A02
  machine: (id) => get(machinePath(id)), // A03
  spc: (id, query) => whenReady(SPC, () => get(machinePath(id, '/spc'), query), () => api.machine(id)), // A04
  sendCommand: (id, body) => post(machinePath(id, '/commands'), body), // A32
  command: (id, commandId) => get(machinePath(id, `/commands/${commandId}`)), // A37
  testSession: (id, sessionId) =>
    whenReady(TESTS, () => get(machinePath(id, `/test-sessions/${encodeURIComponent(sessionId)}`)), async () => {
      await api.testSessions(id, { size: 1 }) // 목록도 없으면 여기서 끝나고, 목록이 있으면 번호가 틀린 것이다
      throw new ApiError({ status: 404, code: 'NOT_FOUND', message: '이 설비에 없는 시험 가동입니다.' })
    }), // A38
  testSessions: (id, query) => whenReady(TESTS, () => getPage(machinePath(id, '/test-sessions'), query), () => api.machine(id)), // A39
  runs: (query) => getPage('/runs', query), // A05
  run: (id) => get(`/runs/${encodeURIComponent(id)}`), // A06

  incidents: (query) => getPage('/alerts', query), // A07
  incident: (id) => get(`/alerts/${id}`), // A08
  claimIncident: (id, body) => post(`/alerts/${id}/claim`, body), // A09
  closeIncident: (id, body) => post(`/alerts/${id}/close`, body), // A10
  relatedRuns: (id, query) => getPage(`/alerts/${id}/related-runs`, query), // A11
  continueProduction: (id, body) => post(`/alerts/${id}/continue-production`, body), // A40
  relatedProducts: (id, query) => getPage(`/alerts/${id}/related-products`, query), // A41
  linkProducts: (id, body) => post(`/alerts/${id}/related-products`, body), // A42

  products: (query) => getPage('/products', query), // A12
  product: (id) => get(`/products/${encodeURIComponent(id)}`), // A13
  holdProduct: (id, body) => post(`/products/${encodeURIComponent(id)}/hold`, body), // A14
  inspectProduct: (id, body) => post(`/products/${encodeURIComponent(id)}/inspections`, body), // A15
  disposeProduct: (id, body) => post(`/products/${encodeURIComponent(id)}/disposition`, body), // A16

  responses: (query) => getPage('/responses', query), // A17
  createResponse: (body) => post('/responses', body), // A18
  response: (id) => get(`/responses/${id}`), // A19
  updateResponse: (id, body) => request('PATCH', `/responses/${id}`, { body }), // A20
  deleteResponse: (id, version) => request('DELETE', `/responses/${id}`, { query: { version } }), // A21
  submitResponse: (id, body) => post(`/responses/${id}/submit`, body), // A35
  reviewResponse: (id, body) => post(`/responses/${id}/review`, body), // A36

  requestAnalysis: (body) => post('/analyses', body, { timeout: AI_TIMEOUT_MS }), // A22
  analyses: (query) => getPage('/analyses', query), // A23
  analysis: (id) => get(`/analyses/${id}`), // A24
  statistics: (query) => get('/statistics', query) // A25
}

/** 대응 건에 연결된 제품만 모은다. 후보가 많아도 연결된 수만큼 찾으면 멈춘다 */
export async function fetchLinkedProducts(incidentId, linkedCount) {
  const linked = []
  const size = 100
  for (let page = 0; linked.length < linkedCount; page++) {
    const { items, total } = await api.relatedProducts(incidentId, { page, size })
    linked.push(...items.filter((product) => product.linked))
    if ((page + 1) * size >= total) break
  }
  return linked
}
