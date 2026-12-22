// 화면이 부르는 API 전부. 주석은 API 명세서의 ID
import { request } from './http'

const get = (path, query) => request('GET', path, { query })
const post = (path, body) => request('POST', path, { body })

export const api = {
  signup: (body) => post('/auth/signup', body), // A26
  login: (body) => post('/auth/login', body), // A27
  logout: () => post('/auth/logout'), // A28
  me: () => get('/me'), // A29
  updateMe: (body) => request('PATCH', '/me', { body }), // A30
  deactivateMe: (body) => request('DELETE', '/me', { body }) // A31. 재발급 A43은 http.js
}
