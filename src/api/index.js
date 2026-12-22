// 화면이 부르는 API 전부. 주석은 API 명세서의 ID
import { request } from './http'

const get = (path, query) => request('GET', path, { query })
const post = (path, body) => request('POST', path, { body })

/** 목록 응답에 page와 size가 없는 API도 있어 요청한 값을 붙여 모양을 맞춘다 */
const getPage = async (path, query = {}) => ({ page: query.page ?? 0, size: query.size ?? 20, ...(await get(path, query)) })

export const api = {
  signup: (body) => post('/auth/signup', body), // A26
  login: (body) => post('/auth/login', body), // A27
  logout: () => post('/auth/logout'), // A28
  me: () => get('/me'), // A29
  updateMe: (body) => request('PATCH', '/me', { body }), // A30
  deactivateMe: (body) => request('DELETE', '/me', { body }), // A31. 재발급 A43은 http.js

  incidents: (query) => getPage('/alerts', query), // A07
  incident: (id) => get(`/alerts/${id}`), // A08
  claimIncident: (id, body) => post(`/alerts/${id}/claim`, body), // A09
  closeIncident: (id, body) => post(`/alerts/${id}/close`, body), // A10
  relatedRuns: (id, query) => getPage(`/alerts/${id}/related-runs`, query), // A11
  continueProduction: (id, body) => post(`/alerts/${id}/continue-production`, body), // A40
  relatedProducts: (id, query) => getPage(`/alerts/${id}/related-products`, query), // A41
  linkProducts: (id, body) => post(`/alerts/${id}/related-products`, body) // A42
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
