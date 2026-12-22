<script setup>
import { onMounted, useTemplateRef } from 'vue'

const props = defineProps({
  title: { type: String, required: true },
  busy: Boolean
})
const emit = defineEmits(['close'])
const dialog = useTemplateRef('dialog')

onMounted(() => dialog.value.showModal())
const requestClose = () => {
  if (!props.busy) emit('close')
}
</script>

<template>
  <Teleport to="body">
    <dialog ref="dialog" aria-labelledby="dialog-title" @cancel.prevent="requestClose" @mousedown.self="requestClose">
      <div class="body">
        <h2 id="dialog-title">{{ title }}</h2>
        <slot />
      </div>
    </dialog>
  </Teleport>
</template>

<style scoped>
dialog {
  width: min(480px, calc(100vw - 32px));
  max-height: calc(100dvh - 32px);
  padding: 0;
  border: 0;
  border-radius: var(--radius-l);
  background: var(--surface);
  color: var(--text);
  box-shadow: var(--shadow-high);
  animation: rise var(--medium) var(--ease);
}
dialog::backdrop {
  background: var(--overlay);
}
.body {
  display: grid;
  gap: 16px;
  padding: 24px;
}
@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
}
</style>
