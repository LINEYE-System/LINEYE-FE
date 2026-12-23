<script setup>
// 불러오는 중, 실패, 빈 목록을 서로 다르게 보여 준다. 다시 불러올 때는 이전 내용을 흐리게 남긴다.
import { CircleAlert } from '@lucide/vue'

defineProps({
  state: { type: Object, required: true },
  empty: Boolean,
  emptyText: { type: String, default: '표시할 내용이 없습니다' },
  rows: { type: Number, default: 5 }
})
</script>

<template>
  <div v-if="state.data" class="content" :class="{ stale: state.loading }" :aria-busy="state.loading">
    <div v-if="empty" class="message">
      <p class="sub">{{ emptyText }}</p>
      <slot name="empty" />
    </div>
    <slot v-else />
  </div>
  <div v-else-if="state.error" class="message" role="alert">
    <CircleAlert :size="20" :stroke-width="1.75" :class="state.error.code === 'NOT_READY' ? 'muted' : 'bad'" aria-hidden="true" />
    <p>{{ state.error.reason ?? state.error.message }}</p>
    <button v-if="state.error.status !== 404" class="btn small" type="button" @click="state.reload()">다시 시도</button>
  </div>
  <div v-else class="skeleton" role="status">
    <span class="sr-only">불러오는 중</span>
    <span v-for="n in rows" :key="n" />
  </div>
</template>

<style scoped>
.content {
  transition: opacity var(--fast) var(--ease);
}
.stale {
  opacity: 0.55;
}
.message {
  display: grid;
  justify-items: center;
  gap: 12px;
  padding: 40px 24px;
  text-align: center;
}
.skeleton {
  display: grid;
  gap: 12px;
  padding: 16px 24px 24px;
}
.skeleton > span:not(.sr-only) {
  height: 20px;
  border-radius: var(--radius-s);
  background: var(--raised);
}
</style>
