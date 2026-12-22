import { reactive, readonly } from 'vue'
import { api } from '@/api'
import { refreshAccessToken, setAccessToken } from '@/api/http'

const state = reactive({ user: null, problem: null })
let restoring = null

export const session = readonly(state)

/** 새로고침 뒤 리프레시 쿠키로 로그인을 이어 간다. 앱을 켤 때 한 번만 실행된다 */
export function restoreSession() {
  restoring ??= (async () => {
    try {
      await refreshAccessToken()
      state.user = await api.me()
    } catch (error) {
      if (error.status !== 401) state.problem = error.message
    }
  })()
  return restoring
}

export async function login(credentials) {
  const { accessToken, ...user } = await api.login(credentials)
  setAccessToken(accessToken)
  Object.assign(state, { user, problem: null })
}

export async function logout() {
  await api.logout()
  endSession()
}

export function endSession() {
  setAccessToken(null)
  state.user = null
}

export function renameSessionUser(name) {
  state.user.name = name
}
