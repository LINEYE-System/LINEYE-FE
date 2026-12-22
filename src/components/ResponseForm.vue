<script setup>
// 조치 기록 입력. 새로 쓰기와 고쳐 쓰기가 같은 칸을 쓴다. 저장과 제출은 부모가 넘긴 함수가 맡는다.
import { computed, reactive, ref } from 'vue'
import FormField from './FormField.vue'
import ModalDialog from './ModalDialog.vue'
import { useAction } from '@/composables/useAction'
import { useUnsavedGuard } from '@/composables/useUnsavedGuard'
import { shortTime } from '@/lib/time'

const props = defineProps({
  initial: { type: Object, required: true },
  analyses: { type: Array, required: true },
  save: { type: Function, required: true },
  submit: { type: Function, required: true }
})
const emit = defineEmits(['conflict'])

const REQUIRED = { title: '제목', inspectionNote: '점검 결과', actionNote: '조치 내용' }
const FIELDS = ['title', 'inspectionNote', 'cause', 'actionNote', 'analysisId']
const pick = (source) => Object.fromEntries(FIELDS.map((key) => [key, source[key] ?? '']))

const form = reactive(pick(props.initial))
const saved = ref(JSON.stringify(form))
const missing = ref({})
const dirty = computed(() => JSON.stringify(form) !== saved.value)
const successes = computed(() => props.analyses.filter((a) => a.status === 'SUCCESS'))

/** 서버는 빠진 칸을 빈 값으로 바꾸므로 항상 전체를 보낸다 */
const body = () => ({
  ...Object.fromEntries(FIELDS.map((key) => [key, form[key].trim()])),
  cause: form.cause.trim() || null,
  analysisId: form.analysisId || null
})
const failed = ref('')
const action = useAction(
  async (run) => {
    await run(body())
    saved.value = JSON.stringify(form)
  },
  { onConflict: () => emit('conflict') }
)
function run(kind) {
  missing.value = Object.fromEntries(
    Object.entries(REQUIRED).filter(([key]) => !form[key].trim()).map(([key, label]) => [key, `${label} 항목을 입력하세요`])
  )
  failed.value = kind
  if (!Object.keys(missing.value).length) action.run(props[kind])
}
const errorOf = (key) => missing.value[key] ?? action.error?.field(key)
const outdated = computed(() => action.error?.code === 'VERSION_CONFLICT')
function takeLatest() {
  Object.assign(form, pick(props.initial))
  saved.value = JSON.stringify(form)
  action.error = null
}

const leaving = ref(null)
useUnsavedGuard(
  () => dirty.value && !action.busy,
  () => new Promise((resolve) => (leaving.value = resolve))
)
function answer(leave) {
  leaving.value(leave)
  leaving.value = null
}
</script>

<template>
  <form class="card card-pad form" novalidate @submit.prevent="run('save')">
    <FormField v-slot="{ id, invalid }" label="제목" :error="errorOf('title')">
      <input :id="id" v-model="form.title" class="input" maxlength="200" :aria-invalid="invalid" />
    </FormField>
    <FormField v-slot="{ id, invalid, describedby }" label="점검 결과" hint="무엇을 확인했고 측정값이 어땠는지 적습니다" :error="errorOf('inspectionNote')">
      <textarea :id="id" v-model="form.inspectionNote" class="textarea" maxlength="4000" :aria-invalid="invalid" :aria-describedby="describedby" />
    </FormField>
    <FormField v-slot="{ id, invalid }" label="원인 (선택)" :error="errorOf('cause')">
      <textarea :id="id" v-model="form.cause" class="textarea short" maxlength="4000" :aria-invalid="invalid" />
    </FormField>
    <FormField v-slot="{ id, invalid, describedby }" label="조치 내용" hint="언제 무엇을 바꿨는지, 조치 뒤 값이 돌아왔는지 적습니다" :error="errorOf('actionNote')">
      <textarea :id="id" v-model="form.actionNote" class="textarea" maxlength="4000" :aria-invalid="invalid" :aria-describedby="describedby" />
    </FormField>
    <FormField v-slot="{ id }" label="참고한 AI 분석 (선택)" :error="errorOf('analysisId')">
      <select :id="id" v-model="form.analysisId" class="select" :disabled="!successes.length">
        <option value="">{{ successes.length ? '연결 안 함' : '이 대응 건에 완료된 분석이 없음' }}</option>
        <option v-for="analysis in successes" :key="analysis.id" :value="analysis.id">
          {{ shortTime(analysis.createdAt) }} {{ analysis.question }}
        </option>
      </select>
    </FormField>
    <div v-if="outdated" class="note is-bad" role="alert">
      <p>다른 탭에서 이 기록을 먼저 고쳤습니다. 이대로 다시 저장하면 지금 화면의 내용으로 덮어씁니다.</p>
      <button class="btn small" type="button" @click="takeLatest">지금 쓴 글을 버리고 고친 내용 불러오기</button>
    </div>
    <p v-else-if="action.error && !action.error.fieldErrors.length" class="note is-bad" role="alert">{{ action.error.message }}</p>
    <div class="foot">
      <div class="actions">
        <button class="btn primary" type="button" :disabled="action.busy" @click="run('submit')">
          {{ action.busy && failed === 'submit' ? '제출 중' : '검토 요청 제출' }}
        </button>
        <button class="btn" type="submit" :disabled="action.busy">{{ action.busy && failed === 'save' ? '저장 중' : '초안 저장' }}</button>
        <slot name="actions" />
      </div>
      <p class="small muted">제출하면 검토가 끝날 때까지 고칠 수 없습니다.</p>
    </div>
  </form>

  <ModalDialog v-if="leaving" title="저장하지 않고 나갈까요?" @close="answer(false)">
    <p class="sub">작성 중인 내용이 사라집니다.</p>
    <div class="actions end">
      <button class="btn" type="button" @click="answer(false)">계속 작성</button>
      <button class="btn primary danger" type="button" @click="answer(true)">저장하지 않고 나가기</button>
    </div>
  </ModalDialog>
</template>

<style scoped>
.form {
  display: grid;
  gap: 20px;
}
.short {
  min-height: 72px;
}
.note .btn {
  margin-top: 8px;
}
.foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  padding-top: 20px;
  border-top: 1px solid var(--hairline);
}
.end {
  justify-content: flex-end;
}
</style>
