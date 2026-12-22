<script setup>
import { useId } from 'vue'

defineProps({
  label: { type: String, required: true },
  options: { type: Array, required: true }
})
const model = defineModel({ type: [String, Number], required: true })
const name = useId()
</script>

<template>
  <fieldset class="segmented">
    <legend class="sr-only">{{ label }}</legend>
    <label v-for="option in options" :key="option.value">
      <input v-model="model" type="radio" class="sr-only" :name="name" :value="option.value" />
      <span>{{ option.label }}</span>
    </label>
  </fieldset>
</template>

<style scoped>
.segmented {
  display: inline-flex;
  margin: 0;
  gap: 2px;
  padding: 4px;
  border: 0;
  border-radius: var(--radius);
  background: var(--raised);
}
label {
  cursor: pointer;
}
label span {
  display: block;
  padding: 4px 12px;
  border-radius: var(--radius-s);
  color: var(--text-2);
  font-size: 14px;
  line-height: 20px;
  white-space: nowrap;
  transition:
    background-color var(--fast) var(--ease),
    color var(--fast) var(--ease);
}
label:hover span {
  color: var(--text);
}
input:checked + span {
  background: var(--surface);
  color: var(--text);
  font-weight: 600;
}
input:focus-visible + span {
  outline: 2px solid var(--accent);
}
</style>
