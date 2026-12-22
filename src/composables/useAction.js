import { shallowReactive } from 'vue'
import { ApiError } from '@/api/http'

/**
 * 버튼 하나가 보내는 변경 요청. 보내는 동안 중복 실행을 막고 서버가 거절한 이유를 남긴다.
 * 409는 내가 보던 내용이 이미 낡았다는 뜻이므로 onConflict에서 화면을 새로 불러온다.
 */
export function useAction(action, { onConflict } = {}) {
  const state = shallowReactive({ busy: false, error: null, run })

  async function run(...args) {
    if (state.busy) return false
    Object.assign(state, { busy: true, error: null })
    try {
      await action(...args)
      return true
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      if (error.status === 409 && onConflict) {
        if (error.code === 'VERSION_CONFLICT') error.message = '다른 사용자가 먼저 변경했습니다. 최신 내용을 불러왔으니 확인하고 다시 시도해 주세요.'
        onConflict()
      }
      state.error = error
      return false
    } finally {
      state.busy = false
    }
  }
  return state
}
