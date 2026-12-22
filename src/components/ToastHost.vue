<script setup>
import { X } from '@lucide/vue'
import { dismissToast, toasts } from '@/composables/useToast'
</script>

<template>
  <div class="host" role="status" aria-live="polite">
    <TransitionGroup name="toast">
      <div v-for="item in toasts" :key="item.id" class="toast" :class="`is-${item.tone}`">
        <p>{{ item.message }}</p>
        <button type="button" aria-label="알림 닫기" @click="dismissToast(item.id)">
          <X :size="16" :stroke-width="1.75" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.host {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 40;
  display: grid;
  gap: 8px;
  width: min(400px, calc(100vw - 48px));
}
.toast {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 12px 12px 16px;
  border-radius: var(--radius-l);
  background: var(--accent);
  box-shadow: var(--shadow-high);
  color: var(--on-accent);
  font-size: 14px;
  line-height: 20px;
}
.toast p {
  flex: 1;
}
.toast.is-bad {
  background: var(--bad-fill);
}
.toast.is-warn {
  background: var(--warn-soft);
  color: var(--on-warn-soft);
}
button {
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
}
.toast-enter-active,
.toast-leave-active {
  transition:
    opacity var(--fast) var(--ease),
    transform var(--fast) var(--ease);
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
</style>
