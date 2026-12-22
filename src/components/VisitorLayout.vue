<script setup>
import BrandLogo from './BrandLogo.vue'
import screwImage from '@/assets/screw.webp'

defineProps({ title: { type: String, required: true } })
</script>

<template>
  <main class="visitor">
    <div class="panel">
      <div class="column">
        <BrandLogo />
        <div class="form">
          <h1>{{ title }}</h1>
          <slot />
        </div>
        <p class="small muted">나사 체결 공정 품질관리 시스템</p>
      </div>
    </div>
    <figure>
      <img :src="screwImage" alt="" width="1600" height="1800" />
      <figcaption>
        <strong>선이 이어져 있으면 제대로 조인 나사입니다</strong>
        <span>LINEYE는 설비 8대의 체결을 하나씩 확인하고, 어긋난 한 건을 생산과 품질 담당자가 함께 끝까지 처리하도록 돕습니다.</span>
      </figcaption>
    </figure>
  </main>
</template>

<style scoped>
.visitor {
  display: grid;
  grid-template-columns: minmax(400px, 5fr) 7fr;
  min-height: 100dvh;
  background: var(--surface);
}
.panel {
  display: grid;
  padding: 40px;
}
.column {
  display: grid;
  grid-template-rows: auto 1fr auto;
  gap: 32px;
  width: min(360px, 100%);
  margin: 0 auto;
}
.form {
  display: grid;
  gap: 24px;
  align-self: center;
}
figure {
  position: relative;
  overflow: hidden;
  background: #c9ced4;
}
img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 60% 60%;
}
figcaption {
  position: relative;
  display: grid;
  gap: 8px;
  max-width: 480px;
  padding: 48px;
  color: var(--text);
}
figcaption strong {
  font-size: 26px;
  line-height: 36px;
  font-weight: 600;
  letter-spacing: -0.01em;
  text-wrap: balance;
}
@media (max-width: 900px) {
  .visitor {
    grid-template-columns: minmax(0, 1fr);
  }
  .panel {
    min-height: 100dvh;
    padding: 24px;
  }
  figure {
    display: none;
  }
}
</style>
