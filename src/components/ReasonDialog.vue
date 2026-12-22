<script setup>
// 사유를 남겨야 하는 변경의 확인 창. 서버가 거절하면 닫지 않고 이유를 보여 준다.
import { ref, useId } from 'vue'
import ModalDialog from './ModalDialog.vue'
import { useAction } from '@/composables/useAction'

const props = defineProps({
  title: { type: String, required: true },
  label: { type: String, default: '사유' },
  confirm: { type: String, required: true },
  danger: Boolean,
  submit: { type: Function, required: true }
})
const emit = defineEmits(['close', 'conflict'])

const id = useId()
const reason = ref('')
const missing = ref(false)
const action = useAction((text) => props.submit(text), { onConflict: () => emit('conflict') })

async function send() {
  missing.value = !reason.value.trim()
  if (missing.value) return
  if (await action.run(reason.value.trim())) emit('close')
}
</script>

<template>
  <ModalDialog :title="title" :busy="action.busy" @close="emit('close')">
    <slot />
    <form class="form" novalidate @submit.prevent="send">
      <div class="field">
        <label class="label" :for="id">{{ label }}</label>
        <textarea
          :id="id"
          v-model="reason"
          class="textarea"
          autofocus
          maxlength="4000"
          :aria-invalid="missing"
          :aria-describedby="`${id}-error`"
        />
        <p v-if="missing" :id="`${id}-error`" class="error">{{ label }} 항목을 입력하세요</p>
      </div>
      <p v-if="action.error" class="note is-bad" role="alert">{{ action.error.reason }}</p>
      <div class="actions end">
        <button class="btn" type="button" :disabled="action.busy" @click="emit('close')">취소</button>
        <button class="btn primary" :class="{ danger }" type="submit" :disabled="action.busy">
          {{ action.busy ? '보내는 중' : confirm }}
        </button>
      </div>
    </form>
  </ModalDialog>
</template>

<style scoped>
.form {
  display: grid;
  gap: 16px;
}
.end {
  justify-content: flex-end;
}
</style>
