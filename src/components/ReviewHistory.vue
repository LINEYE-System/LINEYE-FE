<script setup>
import StatusTag from './StatusTag.vue'
import { RESPONSE_STATUS } from '@/lib/labels'
import { fullTime } from '@/lib/time'

defineProps({ reviews: { type: Array, required: true } })
const statusOf = ({ decision }) => ({ APPROVE: 'APPROVED', REJECT: 'REJECTED' })[decision] ?? 'SUBMITTED'
</script>

<template>
  <section class="card card-pad">
    <div class="card-head"><h2>제출과 검토 이력</h2></div>
    <ol v-if="reviews.length">
      <li v-for="(review, i) in reviews" :key="review.submittedVersion">
        <p class="head"><strong>{{ i + 1 }}차 제출</strong><StatusTag :of="RESPONSE_STATUS" :value="statusOf(review)" /></p>
        <p class="small muted num">{{ fullTime(review.submittedAt) }}</p>
        <template v-if="review.decision">
          <p class="prose">{{ review.comment || '의견 없이 승인했습니다.' }}</p>
          <p class="small muted">{{ review.reviewerName }}, <span class="num">{{ fullTime(review.reviewedAt) }}</span></p>
        </template>
      </li>
    </ol>
    <p v-else class="sub">아직 제출하지 않았습니다</p>
  </section>
</template>

<style scoped>
ol {
  display: grid;
  gap: 16px;
}
li {
  display: grid;
  gap: 4px;
  font-size: 14px;
  line-height: 20px;
}
li + li {
  padding-top: 16px;
  border-top: 1px solid var(--hairline);
}
.head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}
strong {
  font-weight: 600;
}
</style>
