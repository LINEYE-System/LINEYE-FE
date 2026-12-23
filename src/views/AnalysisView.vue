<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import AnalysisResult from '@/components/AnalysisResult.vue'
import FormField from '@/components/FormField.vue'
import ListState from '@/components/ListState.vue'
import MachineFilter from '@/components/MachineFilter.vue'
import PageHeader from '@/components/PageHeader.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import SegmentedControl from '@/components/SegmentedControl.vue'
import StatusTag from '@/components/StatusTag.vue'
import { useAction } from '@/composables/useAction'
import { machineIds } from '@/composables/useMachines'
import { useNow } from '@/composables/useNow'
import { useOpenIncidents } from '@/composables/useOpenIncidents'
import { usePolling } from '@/composables/usePolling'
import { session } from '@/composables/useSession'
import { ANALYSIS_STATUS, INCIDENT_STATUS, POSITION } from '@/lib/labels'
import { fullTime, shortTime } from '@/lib/time'

const route = useRoute()
const router = useRouter()
const isProduction = session.user.role === 'PRODUCTION'
const now = useNow()

// 지난 분석 --------------------------------------------------------
const listQuery = reactive({ machineId: '', page: 0 })
const history = usePolling(() => api.analyses({ ...listQuery, size: 10 }), { source: listQuery })

// 고른 것이 없으면 가장 최근 분석을 보여 준다
const selectedId = computed(() => String(route.query.id ?? history.data?.items[0]?.id ?? ''))
const open = (id) => router.replace({ query: { id } })
const detail = usePolling(
  async () => {
    if (!selectedId.value) return {}
    const analysis = await api.analysis(selectedId.value)
    const incident = analysis.alertId && isProduction ? await api.incident(analysis.alertId) : null
    return { analysis, canWrite: Boolean(incident?.allowedActions.includes('WRITE_RESPONSE')) }
  },
  { source: selectedId }
)
const analysis = computed(() => detail.data?.analysis)
const FAILURE = {
  AI_TIMEOUT: 'AI 서버가 30초 안에 답하지 않았습니다.',
  AI_UPSTREAM: 'AI 서버가 요청을 처리하지 못했습니다.'
}

// 새 요청 ----------------------------------------------------------
const POSITIONS = Object.entries(POSITION).map(([value, label]) => ({ value, label }))
const LIMITS = [20, 50, 100].map((value) => ({ value, label: `${value}건` }))
const EXAMPLES = ['최종 토크가 평소보다 높아진 까닭이 무엇인가요?', '최근 이상이 비트 마모와 관련이 있나요?', '먼저 무엇을 점검해야 하나요?']
const form = reactive({
  machineId: String(route.query.machineId ?? 'M01'),
  alertId: String(route.query.alertId ?? ''),
  position: route.query.position === 'R' ? 'R' : 'L',
  limit: 50,
  question: ''
})
const { items: openIncidents } = useOpenIncidents()
const incidentsHere = computed(() => openIncidents.value.filter((i) => i.machineId === form.machineId))
watch(() => form.machineId, () => (form.alertId = ''))

const missing = ref('')
const startedAt = ref(0)
const elapsed = computed(() => Math.max(0, Math.round((now.value - startedAt.value) / 1000)))
const request = useAction(async () => {
  startedAt.value = Date.now()
  try {
    const { id } = await api.requestAnalysis({ ...form, question: form.question.trim(), alertId: form.alertId || null })
    form.question = ''
    open(id)
  } finally {
    history.reload({ quiet: true }) // 실패한 요청도 서버에 기록으로 남는다
  }
})
function submit() {
  missing.value = form.question.trim() ? '' : '질문을 입력하세요'
  if (!missing.value) request.run()
}
const isAiFailure = computed(() => [502, 504].includes(request.error?.status))
</script>

<template>
  <PageHeader title="AI 분석" />
  <div class="layout">
    <div class="stack">
      <section v-if="isProduction" class="card card-pad">
        <div class="card-head"><h2>분석 요청</h2></div>
        <form novalidate @submit.prevent="submit">
          <div class="pair">
            <FormField v-slot="{ id }" label="설비" :error="request.error?.field('machineId')">
              <select :id="id" v-model="form.machineId" class="select">
                <option v-for="machine in machineIds" :key="machine">{{ machine }}</option>
              </select>
            </FormField>
            <FormField v-slot="{ id }" label="대응 건 (선택)" :error="request.error?.field('alertId')">
              <select :id="id" v-model="form.alertId" class="select" :disabled="!incidentsHere.length">
                <option value="">{{ incidentsHere.length ? '연결 안 함' : '진행 중인 건 없음' }}</option>
                <option v-for="incident in incidentsHere" :key="incident.id" :value="incident.id">
                  #{{ incident.id }} {{ INCIDENT_STATUS[incident.status].label }}
                </option>
              </select>
            </FormField>
          </div>
          <div class="choices">
            <div class="field"><span class="label">체결 위치</span><SegmentedControl v-model="form.position" label="체결 위치" :options="POSITIONS" /></div>
            <div class="field"><span class="label">최근 작업 수</span><SegmentedControl v-model="form.limit" label="최근 작업 수" :options="LIMITS" /></div>
          </div>
          <FormField v-slot="{ id, invalid, describedby }" label="질문" :error="missing || request.error?.field('question')">
            <textarea :id="id" v-model="form.question" class="textarea" maxlength="1000" :aria-invalid="invalid" :aria-describedby="describedby" />
          </FormField>
          <div v-if="!form.question" class="examples">
            <button v-for="example in EXAMPLES" :key="example" class="link small" type="button" @click="form.question = example">{{ example }}</button>
          </div>
          <div v-if="request.error && !request.error.fieldErrors.length" class="note is-bad" role="alert">
            <p>{{ request.error.message }}</p>
            <p v-if="isAiFailure">질문은 그대로 두었습니다. 다시 요청하거나, 분석 없이 점검을 먼저 진행하세요.</p>
          </div>
          <button class="btn primary wide" type="submit" :disabled="request.busy">
            <template v-if="request.busy">분석 중 <span class="num" aria-live="off">{{ elapsed }}초</span></template>
            <template v-else>분석 요청</template>
          </button>
          <p class="small muted">길면 30초까지 걸립니다. 답은 원인 후보일 뿐이고, 설비 제어나 제품 판단에 자동으로 쓰이지 않습니다.</p>
        </form>
      </section>
      <p v-else class="note">분석 요청은 생산 담당자가 합니다. 여기서는 저장된 분석을 볼 수 있습니다.</p>

      <section class="card">
        <div class="card-head pad">
          <h2>지난 분석</h2>
          <MachineFilter v-model="listQuery.machineId" class="filter" @update:model-value="listQuery.page = 0" />
        </div>
        <ListState :state="history" :empty="!history.data?.items.length" empty-text="저장된 분석이 없습니다">
          <ul class="history">
            <li v-for="item in history.data.items" :key="item.id">
              <RouterLink :to="{ query: { id: item.id } }" replace :aria-current="item.id === selectedId ? 'true' : undefined">
                <span class="question">{{ item.question }}</span>
                <span class="small muted row">
                  <span>{{ item.machineId }} {{ POSITION[item.position] }}, {{ item.requesterName }}, <span class="num">{{ shortTime(item.createdAt) }}</span></span>
                  <StatusTag v-if="item.status !== 'SUCCESS'" :of="ANALYSIS_STATUS" :value="item.status" />
                </span>
              </RouterLink>
            </li>
          </ul>
          <PaginationBar :page="history.data" @change="listQuery.page = $event" />
        </ListState>
      </section>
    </div>

    <section class="card card-pad detail" aria-live="polite">
      <div v-if="request.busy" class="placeholder" role="status">
        <p>최근 작업의 측정값과 SPC 평가를 모아 분석하고 있습니다</p>
      </div>
      <div v-else-if="!selectedId" class="placeholder">
        <p class="sub">저장된 분석이 없습니다</p>
      </div>
      <ListState v-else :state="detail" :rows="8">
        <article v-if="analysis" class="stack">
          <header>
            <h2>{{ analysis.question }}</h2>
            <p class="small muted">
              설비 {{ analysis.machineId }} {{ POSITION[analysis.position] }}, 최근 {{ analysis.limit }}건 기준,
              {{ analysis.requesterName }} <span class="num">{{ fullTime(analysis.createdAt) }}</span>
              <template v-if="analysis.alertId">, <RouterLink :to="`/alerts/${analysis.alertId}`" class="link num">대응 건 #{{ analysis.alertId }}</RouterLink></template>
            </p>
          </header>
          <AnalysisResult v-if="analysis.status === 'SUCCESS'" :analysis="analysis" />
          <p v-else-if="analysis.status === 'FAILED'" class="note is-bad">{{ FAILURE[analysis.errorCode] ?? '분석하지 못했습니다.' }} 답 없이 실패 기록만 남았습니다.</p>
          <p v-else class="note">아직 분석 중입니다. <button class="link plain" type="button" @click="detail.reload()">다시 확인</button></p>
          <div v-if="detail.data.canWrite && analysis.status === 'SUCCESS'">
            <RouterLink :to="{ path: '/responses/new', query: { alertId: analysis.alertId, analysisId: analysis.id } }" class="btn primary">이 분석을 참고해 조치 기록 작성</RouterLink>
          </div>
        </article>
      </ListState>
    </section>
  </div>
</template>

<style scoped>
.layout {
  display: grid;
  grid-template-columns: 392px minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}
form {
  display: grid;
  gap: 16px;
}
.pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px 12px;
}
.choices {
  display: flex;
  flex-wrap: wrap;
  gap: 16px 24px;
}
.examples {
  display: grid;
  justify-items: start;
  gap: 4px;
  margin-top: -8px;
}
.examples button,
.plain {
  padding: 0;
  border: 0;
  background: none;
  text-align: left;
}
.pad {
  margin: 0;
  padding: 16px 24px 8px;
}
.filter {
  display: flex;
  align-items: center;
  gap: 8px;
}
.filter :deep(.label) {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
.filter :deep(.select) {
  width: 120px;
}
.history li {
  border-top: 1px solid var(--hairline);
}
.history a {
  display: grid;
  gap: 4px;
  padding: 12px 24px;
  transition: background-color var(--fast) var(--ease);
}
.history a:hover {
  background: var(--hover);
}
.history a:focus-visible {
  outline-offset: -2px;
}
.history a[aria-current] {
  background: var(--accent-soft);
}
.question {
  display: -webkit-box;
  overflow: hidden;
  font-size: 14px;
  line-height: 20px;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.detail {
  position: sticky;
  top: 24px;
  min-height: 320px;
}
.detail header {
  display: grid;
  gap: 4px;
}
.placeholder {
  display: grid;
  place-items: center;
  min-height: 272px;
  text-align: center;
}
@media (max-width: 1100px) {
  .layout {
    grid-template-columns: minmax(0, 1fr);
  }
  .detail {
    position: static;
  }
}
</style>
