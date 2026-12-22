<script setup>
// 접수부터 종료까지 여섯 단계. 끝난 단계, 지금 단계, 남은 단계를 모양과 글로 함께 구분한다.
import { computed } from 'vue'
import { Check } from '@lucide/vue'
import { ROLE } from '@/lib/labels'

const props = defineProps({ steps: { type: Array, required: true } })
const current = computed(() => props.steps.findIndex((step) => !step.done))
</script>

<template>
  <ol class="card progress" aria-label="처리 단계">
    <li v-for="(step, i) in steps" :key="step.key" :class="{ done: step.done, current: i === current }" :aria-current="i === current ? 'step' : undefined">
      <span class="mark" aria-hidden="true">
        <Check v-if="step.done" :size="14" :stroke-width="2.25" />
        <template v-else>{{ i + 1 }}</template>
      </span>
      <span class="label">{{ step.label }}<span class="sr-only">{{ step.done ? ' 완료' : i === current ? ' 진행 중' : ' 예정' }}</span></span>
      <span class="small muted">{{ ROLE[step.role].replace(' 담당자', '') }}</span>
      <span class="small detail">{{ step.detail }}</span>
    </li>
  </ol>
</template>

<style scoped>
.progress {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  padding: 20px 12px;
}
li {
  position: relative;
  display: grid;
  grid-template-columns: 24px 1fr auto;
  align-items: center;
  align-content: start;
  gap: 4px 8px;
  padding: 0 12px;
}
li + li::before {
  content: '';
  position: absolute;
  top: 2px;
  bottom: 2px;
  left: 0;
  width: 1px;
  background: var(--hairline);
}
.mark {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border: 1.5px solid var(--border);
  border-radius: 50%;
  color: var(--text-3);
  font-size: 13px;
  line-height: 1;
}
.label {
  font-weight: 500;
  white-space: nowrap;
}
.detail {
  grid-column: 2 / -1;
  color: var(--text-2);
}
.done .mark {
  border-color: var(--text-2);
  background: var(--text-2);
  color: #fff;
}
.current .mark {
  border-color: var(--accent);
  background: var(--accent);
  color: #fff;
  font-weight: 600;
}
.current .label {
  color: var(--accent);
  font-weight: 600;
}
@media (max-width: 1280px) {
  .progress {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    row-gap: 16px;
  }
  li:nth-child(3n + 1)::before {
    display: none;
  }
}
@media (max-width: 640px) {
  .progress {
    grid-template-columns: minmax(0, 1fr);
    row-gap: 12px;
  }
  li::before {
    display: none;
  }
}
</style>
