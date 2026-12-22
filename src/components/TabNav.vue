<script setup>
// 주소의 tab 값으로 바뀌는 화면 안 탭. 링크로 공유하고 뒤로 가기로 돌아올 수 있다.
defineProps({
  tabs: { type: Array, required: true },
  current: { type: String, required: true },
  label: { type: String, required: true }
})
</script>

<template>
  <nav class="tabs" :aria-label="label">
    <RouterLink
      v-for="tab in tabs"
      :key="tab.key"
      :to="tab.to ?? { query: { tab: tab.key } }"
      replace
      :aria-current="tab.key === current ? 'page' : undefined"
    >
      {{ tab.label }}<span v-if="tab.count !== undefined" class="num muted">{{ tab.count }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.tabs {
  display: flex;
  gap: 4px;
  overflow-x: auto;
  border-bottom: 1px solid var(--hairline);
}
a {
  position: relative;
  display: flex;
  gap: 6px;
  margin-bottom: 4px;
  padding: 6px 12px;
  border-radius: var(--radius);
  color: var(--text-2);
  line-height: 20px;
  white-space: nowrap;
  transition:
    background-color var(--fast) var(--ease),
    color var(--fast) var(--ease);
}
a:hover {
  background: var(--hover);
  color: var(--text);
}
a[aria-current] {
  color: var(--text);
  font-weight: 600;
}
a[aria-current]::after {
  content: '';
  position: absolute;
  right: 12px;
  bottom: -4px;
  left: 12px;
  height: 2px;
  border-radius: var(--radius-full);
  background: var(--accent);
}
a:focus-visible {
  outline-offset: -2px;
}
.num {
  font-weight: 400;
}
</style>
