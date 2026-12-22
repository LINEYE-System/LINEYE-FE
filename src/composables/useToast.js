import { reactive } from 'vue'

export const toasts = reactive([])
let lastId = 0

export function toast(message, tone = 'ok') {
  const id = ++lastId
  toasts.push({ id, message, tone })
  setTimeout(() => dismissToast(id), tone === 'ok' ? 4_000 : 8_000)
}

export function dismissToast(id) {
  const index = toasts.findIndex((t) => t.id === id)
  if (index >= 0) toasts.splice(index, 1)
}
