<script setup>
// 이름표, 입력 칸, 도움말, 오류를 한 묶음으로. 오류는 입력 칸과 연결해 읽어 준다
import { useId } from 'vue'

defineProps({
  label: { type: String, required: true },
  hint: { type: String, default: '' },
  error: { type: String, default: '' }
})
const id = useId()
</script>

<template>
  <div class="field">
    <label class="label" :for="id">{{ label }}</label>
    <slot :id="id" :invalid="Boolean(error)" :describedby="`${id}-text`" />
    <p v-if="error || hint" :id="`${id}-text`" :class="error ? 'error' : 'small muted'">{{ error || hint }}</p>
  </div>
</template>
