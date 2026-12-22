<script setup>
import { computed, nextTick, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/api'
import IncidentBrief from '@/components/IncidentBrief.vue'
import ListState from '@/components/ListState.vue'
import ModalDialog from '@/components/ModalDialog.vue'
import PageHeader from '@/components/PageHeader.vue'
import ResponseBody from '@/components/ResponseBody.vue'
import ResponseForm from '@/components/ResponseForm.vue'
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
const state = usePolling(async () => {
  const record = await api.response(props.responseId)
  return { record, incident: await api.incident(record.alertId) }
})

const record = computed(() => state.data?.record)
const isMine = computed(() => record.value.authorId === session.user.id)
const editable = computed(() => isMine.value && ['DRAFT', 'REJECTED'].includes(record.value.status))
const rejection = computed(() => (record.value.status === 'REJECTED' ? record.value.reviews.findLast((r) => r.decision === 'REJECT') : null))
const canReview = computed(() => session.user.role === 'QUALITY' && record.value.status === 'SUBMITTED')

const update = async (body) => api.updateResponse(props.responseId, { ...body, version: record.value.version })
async function save(body) {
  const { version } = await update(body)
  record.value.version = version
  toast('저장했습니다.')
}
async function submit(body) {
  const { version } = await update(body)
  record.value.version = version
  await api.submitResponse(props.responseId, { version })
  toast('검토를 요청했습니다.')
  state.reload()
}

const removing = ref(false)
const removed = ref(false)
const remove = useAction(async () => {
  const { alertId, version } = record.value
  await api.deleteResponse(props.responseId, version)
  toast('초안을 삭제했습니다.')
  // 입력 칸을 먼저 없애야 저장하지 않은 글이 있다고 묻지 않는다
  removed.value = true
  await nextTick()
  router.replace(`/alerts/${alertId}`)
})
</script>

<template>
  <PageHeader :title="record?.title ?? '조치 기록'" :back="{ to: '/responses', label: '조치 기록' }">
    <template #beside><StatusTag v-if="record" :of="RESPONSE_STATUS" :value="record.status" /></template>
    <RouterLink v-if="record && canReview" :to="`/reviews/${responseId}`" class="btn primary">보고 검토하기</RouterLink>
    <template v-if="record" #meta>
      <span>작성자 {{ record.authorName }}</span>
      <span>마지막 변경 <span class="num">{{ fullTime(record.updatedAt) }}</span></span>
    </template>
  </PageHeader>

  <ListState :state="state" :rows="8">
    <div class="split">
      <div class="stack">
        <section v-if="rejection" class="note is-bad" aria-label="반려 사유">
          <strong>반려 사유</strong>
          <p class="prose">{{ rejection.comment }}</p>
          <p class="small">{{ rejection.reviewerName }}, <span class="num">{{ fullTime(rejection.reviewedAt) }}</span></p>
        </section>
        <ResponseForm
          v-if="editable && !removed"
          :initial="record"
          :analyses="state.data.incident.analyses"
          :save="save"
          :submit="submit"
          @conflict="state.reload({ quiet: true })"
        >
          <template v-if="record.status === 'DRAFT'" #actions>
            <button class="btn danger" type="button" @click="removing = true">초안 삭제</button>
          </template>
        </ResponseForm>
        <ResponseBody v-else :record="record" />
        <p v-if="record.analysisId" class="small">
          <RouterLink :to="{ path: '/analysis', query: { id: record.analysisId } }" class="link">참고한 AI 분석 보기</RouterLink>
        </p>
      </div>
      <div class="stack">
        <IncidentBrief :detail="state.data.incident" />
        <ReviewHistory :reviews="record.reviews" />
      </div>
    </div>
  </ListState>

  <ModalDialog v-if="removing" title="이 초안을 삭제할까요?" :busy="remove.busy" @close="removing = false">
    <p class="sub">삭제한 초안은 되살릴 수 없습니다. 같은 대응 건에 새로 작성할 수는 있습니다.</p>
    <p v-if="remove.error" class="note is-bad" role="alert">{{ remove.error.message }}</p>
    <div class="actions end">
      <button class="btn" type="button" :disabled="remove.busy" @click="removing = false">취소</button>
      <button class="btn primary danger" type="button" :disabled="remove.busy" @click="remove.run()">삭제</button>
    </div>
  </ModalDialog>
</template>

<style scoped>
strong {
  font-weight: 600;
}
.end {
  justify-content: flex-end;
}
</style>
