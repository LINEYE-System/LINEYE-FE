import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

/** 목록 조건을 주소창에 둔다. 새로고침, 뒤로 가기, 링크 공유에서 같은 목록이 나온다 */
export function useQueryFilters(defaults) {
  const route = useRoute()
  const router = useRouter()

  const filters = computed(() => {
    const values = { ...defaults, page: 0 }
    for (const key of Object.keys(values)) {
      if (route.query[key] !== undefined) values[key] = route.query[key]
    }
    values.page = Number(values.page) || 0
    return values
  })

  /** 조건을 바꾸면 1페이지로 돌아간다 */
  function setFilters(patch) {
    const next = { ...filters.value, page: 0, ...patch }
    const query = Object.fromEntries(
      Object.entries(next).filter(([key, value]) => String(value) !== String(key === 'page' ? 0 : defaults[key]))
    )
    router.replace({ query })
  }
  const resetFilters = () => router.replace({ query: {} })
  const isFiltered = computed(() => Object.keys(defaults).some((key) => String(filters.value[key]) !== String(defaults[key])))

  return { filters, setFilters, resetFilters, isFiltered }
}
