<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/api'
import AnalysisResult from '@/components/AnalysisResult.vue'
import FormField from '@/components/FormField.vue'
import IncidentBrief from '@/components/IncidentBrief.vue'
import ListState from '@/components/ListState.vue'
import PageHeader from '@/components/PageHeader.vue'
import ResponseBody from '@/components/ResponseBody.vue'
import ReviewHistory from '@/components/ReviewHistory.vue'
import StatusTag from '@/components/StatusTag.vue'
import { useAction } from '@/composables/useAction'
import { usePolling } from '@/composables/usePolling'
import { session } from '@/composables/useSession'
import { toast } from '@/composables/useToast'
import { RESPONSE_STATUS } from '@/lib/labels'
import { fullTime } from '@/lib/time'

const props = defineProps({ responseId: { type: String, required: true } })
const router = useRouter()
const isQuality = session.user.role === 'QUALITY'

const state = usePolling(async () => {
  if (!isQuality) return {}
  const record = await api.response(props.responseId)
  const [incident, analysis] = await Promise.all([
    api.incident(record.alertId),
    record.analysisId ? api.analysis(record.analysisId) : null
  ])
  return { record, incident, analysis }
})
const record = computed(() => state.data?.record)

const comment = ref('')
const missing = ref(false)
const review = useAction(
  async (decision) => {
    await api.reviewResponse(props.responseId, { version: record.value.version, decision, comment: comment.value.trim() || null })
    toast(decision === 'APPROVE' ? '조치 보고를 승인했습니다. 설비와 제품은 따로 확인하세요.' : '반려했습니다. 담당자가 고쳐서 다시 제출합니다.')
    router.push(`/alerts/${record.value.alertId}`)
  },
  { onConflict: () => state.reload({ quiet: true }) }
)
function decide(decision) {
  missing.value = decision === 'REJECT' && !comment.value.trim()
  if (!missing.value) review.run(decision)
}
</script>

<template>
  <PageHeader :title="record ? record.title : '조치 보고 검토'" :back="{ to: { path: '/responses', query: { status: 'SUBMITTED' } }, label: '검토 대기 목록' }">
    <template #beside><StatusTag v-if="record" :of="RESPONSE_STATUS" :value="record.status" /></template>
    <template v-if="record" #meta>
      <span>작성자 {{ record.authorName }}</span>
      <span>제출 <span class="num">{{ fullTime(record.reviews.at(-1)?.submittedAt) }}</span></span>
    </template>
  </PageHeader>

  <div v-if="!isQuality" class="note denied">
    <p>조치 보고 검토는 품질관리 담당자만 할 수 있습니다.</p>
    <RouterLink :to="`/responses/${responseId}`" class="link">조치 기록 내용 보기</RouterLink>
  </div>
  <ListState v-else :state="state" :rows="8">
    <div class="split">
      <div class="stack">
        <ResponseBody :record="record" />
        <section v-if="state.data.analysis" class="card card-pad">
          <div class="card-head"><h2>담당자가 참고한 AI 분석</h2></div>
          <AnalysisResult v-if="state.data.analysis.status === 'SUCCESS'" :analysis="state.data.analysis" />
          <p v-else class="sub">완료되지 않은 분석입니다</p>
        </section>
        <section v-if="record.status === 'SUBMITTED'" class="card card-pad decision">
          <h2>검토 결과</h2>
          <FormField v-slot="{ id, invalid, describedby }" label="의견" hint="반려할 때는 무엇을 고쳐야 하는지 꼭 적습니다" :error="missing ? '반려 사유를 입력하세요' : review.error?.field('comment')">
            <textarea :id="id" v-model="comment" class="textarea" maxlength="4000" :aria-invalid="invalid" :aria-describedby="describedby" />
          </FormField>
          <p v-if="review.error && !review.error.fieldErrors.length" class="note is-bad" role="alert">{{ review.error.message }}</p>
          <div class="actions">
            <button class="btn primary" type="button" :disabled="review.busy" @click="decide('APPROVE')">보고 승인</button>
            <button class="btn danger" type="button" :disabled="review.busy" @click="decide('REJECT')">반려</button>
          </div>
          <p class="small muted">보고 승인은 조치 내용을 확인했다는 뜻입니다. 설비 재가동과 제품 사용 승인은 따로 판단합니다.</p>
        </section>
        <p v-else class="note">이미 검토가 끝난 보고입니다. <RouterLink :to="`/alerts/${record.alertId}`" class="link">대응 건으로 이동</RouterLink></p>
      </div>
      <div class="stack">
        <IncidentBrief :detail="state.data.incident" />
        <ReviewHistory :reviews="record.reviews" />
      </div>
    </div>
  </ListState>
</template>

<style scoped>
.decision {
  display: grid;
  gap: 12px;
}
.denied {
  display: grid;
  gap: 8px;
  justify-items: start;
}
</style>
