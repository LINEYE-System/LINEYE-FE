// BE에 아직 없는 API를 부르는 방법. API가 모두 생기면 이 파일을 지우고 index.js에서 바로 부른다.
import { ApiError } from './http'

const missing = new Set() // 없다고 확인한 API. 새로고침하면 다시 확인한다

/**
 * 없는 API와 없는 대상은 똑같이 404로 온다. 404를 받으면 대상이 있는지 물어보고, 있으면 API가 아직 없는 것으로 본다.
 * name은 안내문에 쓸 API 이름, exists는 대상이 없으면 실패하는 조회다.
 */
export async function whenReady(name, call, exists) {
  if (!missing.has(name)) {
    try {
      return await call()
    } catch (error) {
      if (error.status !== 404) throw error
      await exists()
      missing.add(name)
    }
  }
  throw new ApiError({ status: 404, code: 'NOT_READY', message: `아직 서버에 없는 기능입니다. BE에 ${name}가 생기면 바로 쓸 수 있습니다.` })
}
