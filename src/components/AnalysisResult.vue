<script setup>
// AI 답과 서버가 계산한 숫자를 구분해 보여 준다. AI 답은 후보일 뿐 확정이 아니다.
import { METRICS, measure } from '@/lib/format'

defineProps({ analysis: { type: Object, required: true } })
</script>

<template>
  <div class="result">
    <p class="summary">{{ analysis.summary }}</p>
    <div class="columns">
      <section>
        <h3>원인 후보</h3>
        <ul class="bullets"><li v-for="item in analysis.candidates" :key="item">{{ item }}</li></ul>
      </section>
      <section>
        <h3>먼저 확인할 것</h3>
        <ul class="bullets"><li v-for="item in analysis.checks" :key="item">{{ item }}</li></ul>
      </section>
    </div>
    <section>
      <h3>근거 숫자 <span class="small muted">서버가 최근 {{ analysis.context?.runCount ?? analysis.limit }}건으로 계산</span></h3>
      <div class="table-wrap">
        <table class="table evidence">
          <thead><tr><th scope="col">지표</th><th scope="col" class="right">기준 평균</th><th scope="col" class="right">최근 평균</th><th scope="col">판정</th></tr></thead>
          <tbody>
            <tr v-for="row in analysis.evidence" :key="row.metric">
              <td>{{ METRICS[row.metric].label }}</td>
              <td class="right">{{ measure(row.metric, row.baselineMean) }}</td>
              <td class="right">{{ measure(row.metric, row.recentMean) }}</td>
              <td :class="{ warn: /이상|이탈|초과|미만/.test(row.note) }">{{ row.note }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
    <section class="note">
      <h3>이 답의 한계</h3>
      <ul class="bullets"><li v-for="item in analysis.limitations" :key="item">{{ item }}</li></ul>
    </section>
  </div>
</template>

<style scoped>
.result {
  display: grid;
  gap: 20px;
}
.summary {
  max-width: 72ch;
  font-size: 17px;
  line-height: 28px;
}
.columns {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px 32px;
}
h3 {
  margin-bottom: 4px;
}
.bullets {
  display: grid;
  gap: 4px;
}
.bullets li {
  position: relative;
  padding-left: 14px;
}
.bullets li::before {
  content: '';
  position: absolute;
  top: 0.65em;
  left: 0;
  width: 5px;
  height: 1.5px;
  background: var(--text-3);
}
.evidence th:first-child,
.evidence td:first-child {
  padding-left: 0;
}
.evidence th:last-child,
.evidence td:last-child {
  padding-right: 0;
}
@media (max-width: 640px) {
  .columns {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
