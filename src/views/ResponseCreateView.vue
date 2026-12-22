<script setup>
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import IncidentBrief from '@/components/IncidentBrief.vue'
import ListState from '@/components/ListState.vue'
import PageHeader from '@/components/PageHeader.vue'
import ResponseForm from '@/components/ResponseForm.vue'
import { usePolling } from '@/composables/usePolling'
import { toast } from '@/composables/useToast'

const route = useRoute()
const router = useRouter()
const alertId = String(route.query.alertId ?? '')
const state = usePolling(() => api.incident(alertId))

async function save(body) {
  const { id } = await api.createResponse({ ...body, alertId })
  toast('초안을 저장했습니다.')
  router.replace(`/responses/${id}`)
}
async function submit(body) {
  // 작성과 제출은 서버에서 두 요청이다. 제출만 실패해도 초안은 남으므로 그 화면으로 옮긴다
  const { id, version } = await api.createResponse({ ...body, alertId })
  try {
    await api.submitResponse(id, { version })
    toast('검토를 요청했습니다.')
  } catch (error) {
    toast(`초안은 저장했지만 제출하지 못했습니다. ${error.message}`, 'bad')
  }
  router.replace(`/responses/${id}`)
}
</script>

<template>
  <PageHeader title="조치 기록 작성" :back="{ to: alertId ? `/alerts/${alertId}` : '/alerts', label: alertId ? `대응 건 #${alertId}` : '이상 대응' }" />
  <p v-if="!alertId" class="note">어느 대응 건의 조치인지 알 수 없습니다. 이상 대응 화면에서 담당 건을 열어 작성하세요.</p>
  <ListState v-else :state="state" :rows="8">
    <div class="split">
      <ResponseForm
        v-if="state.data.allowedActions.includes('WRITE_RESPONSE')"
        :initial="{ analysisId: String(route.query.analysisId ?? '') }"
        :analyses="state.data.analyses"
        :save="save"
        :submit="submit"
        @conflict="state.reload({ quiet: true })"
      />
      <p v-else class="note">
        지금은 조치 기록을 새로 쓸 수 없습니다. 이 대응 건을 접수한 담당자만, 조치 중일 때 한 건을 작성할 수 있습니다.
      </p>
      <IncidentBrief :detail="state.data" />
    </div>
  </ListState>
</template>
