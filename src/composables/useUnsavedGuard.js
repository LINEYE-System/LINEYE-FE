import { onBeforeUnmount, onMounted } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { session } from './useSession'

/**
 * 저장하지 않은 글이 있으면 화면을 떠나기 전에 확인한다. ask는 떠나도 되는지 답하는 함수.
 * 로그인이 끝나 로그인 화면으로 갈 때는 묻지 않는다. 이미 화면이 사라져 답할 수 없다.
 */
export function useUnsavedGuard(isDirty, ask) {
  const warn = (event) => {
    if (isDirty()) event.preventDefault()
  }
  onMounted(() => addEventListener('beforeunload', warn))
  onBeforeUnmount(() => removeEventListener('beforeunload', warn))
  onBeforeRouteLeave(() => !session.user || !isDirty() || ask())
}
