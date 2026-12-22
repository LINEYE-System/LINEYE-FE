<script setup>
// 제품 판단. 조건이 안 되는 행동은 숨기지 않고 왜 안 되는지 적는다. 최종 판단은 서버가 다시 검사한다.
import { computed, reactive, ref } from 'vue'
import { api } from '@/api'
import FormField from './FormField.vue'
import ReasonDialog from './ReasonDialog.vue'
import { useAction } from '@/composables/useAction'
import { toast } from '@/composables/useToast'
import { INSPECTION_RESULT } from '@/lib/labels'
import { approveBlock, scrapBlock } from '@/lib/product'

const props = defineProps({ detail: { type: Object, required: true } })
const emit = defineEmits(['changed'])

const product = computed(() => props.detail.product)
const latest = computed(() => props.detail.inspections.at(-1)?.result ?? null)
const complete = computed(() => Boolean(product.value.leftResult && product.value.rightResult))
const finished = computed(() => ['APPROVED', 'SCRAPPED'].includes(product.value.status))
const held = computed(() => product.value.status === 'HOLD')
const cannotApprove = computed(() => approveBlock(product.value, latest.value))
const cannotScrap = computed(() => scrapBlock(product.value, latest.value))

const inspection = reactive({ result: '', note: '' })
const missing = reactive({ result: '', note: '' })
const inspect = useAction(
  async () => {
    await api.inspectProduct(product.value.id, { version: product.value.version, ...inspection })
    toast('검사 결과를 기록했습니다.')
    Object.assign(inspection, { result: '', note: '' })
    emit('changed')
  },
  { onConflict: () => emit('changed') }
)
function submitInspection() {
  missing.result = inspection.result ? '' : '검사 결과를 선택하세요'
  missing.note = inspection.note.trim() ? '' : '판단 근거를 입력하세요'
  if (!missing.result && !missing.note) inspect.run()
}

const dialog = ref(null)
const version = () => product.value.version
const dialogs = {
  HOLD: {
    title: '이 제품을 보류할까요?',
    label: '보류 사유',
    confirm: '보류',
    text: '보류하면 외부 검사 결과를 기록한 뒤에 승인하거나 폐기할 수 있습니다.',
    submit: (reason) => api.holdProduct(product.value.id, { version: version(), reason }),
    done: '제품을 보류했습니다.'
  },
  APPROVE: {
    title: '사용을 승인할까요?',
    label: '판단 근거',
    confirm: '사용 승인',
    text: '승인하면 되돌릴 수 없습니다. 조치 보고 승인이나 설비 재가동과는 별개의 판단입니다.',
    submit: (reason) => api.disposeProduct(product.value.id, { version: version(), decision: 'APPROVE', reason }),
    done: '사용을 승인했습니다.'
  },
  SCRAP: {
    title: '이 제품을 폐기할까요?',
    label: '판단 근거',
    confirm: '폐기',
    danger: true,
    text: '폐기하면 되돌릴 수 없습니다.',
    submit: (reason) => api.disposeProduct(product.value.id, { version: version(), decision: 'SCRAP', reason }),
    done: '제품을 폐기 처리했습니다.'
  }
}
const active = computed(() => dialogs[dialog.value])
async function submit(reason) {
  const { done } = active.value
  await active.value.submit(reason)
  toast(done)
  emit('changed')
}
</script>

<template>
  <section class="card card-pad">
    <div class="card-head"><h2>품질 판단</h2></div>
    <p v-if="finished" class="sub">{{ product.status === 'APPROVED' ? '사용 승인된' : '폐기된' }} 제품입니다. 더 바꿀 수 없습니다.</p>
    <div v-else class="stack">
      <form v-if="held" class="inspection" novalidate @submit.prevent="submitInspection">
        <h3>외부 검사 결과 기록</h3>
        <p class="small muted">시스템 밖에서 한 검사의 결과를 옮겨 적습니다.</p>
        <fieldset :aria-describedby="missing.result ? 'inspection-error' : undefined">
          <legend class="sr-only">검사 결과</legend>
          <label v-for="(item, key) in INSPECTION_RESULT" :key="key" :class="{ blocked: key === 'PASS' && !complete }">
            <input v-model="inspection.result" type="radio" name="inspection" :value="key" :disabled="key === 'PASS' && !complete" />
            {{ item.label }}
          </label>
        </fieldset>
        <p v-if="!complete" class="small muted">좌우 체결이 끝나지 않아 적합은 고를 수 없습니다.</p>
        <p v-if="missing.result" id="inspection-error" class="small bad">{{ missing.result }}</p>
        <FormField v-slot="{ id, invalid }" label="판단 근거" :error="missing.note || inspect.error?.field('note')">
          <textarea :id="id" v-model="inspection.note" class="textarea" maxlength="4000" :aria-invalid="invalid" />
        </FormField>
        <p v-if="inspect.error && !inspect.error.fieldErrors.length" class="note is-bad" role="alert">{{ inspect.error.message }}</p>
        <button class="btn" type="submit" :disabled="inspect.busy">{{ inspect.busy ? '저장 중' : '검사 결과 저장' }}</button>
      </form>

      <div class="decisions">
        <div>
          <button class="btn wide" :class="{ primary: !cannotApprove }" type="button" :disabled="Boolean(cannotApprove)" @click="dialog = 'APPROVE'">사용 승인</button>
          <p v-if="cannotApprove" class="small muted">{{ cannotApprove }}</p>
        </div>
        <div>
          <button class="btn wide danger" type="button" :disabled="Boolean(cannotScrap)" @click="dialog = 'SCRAP'">폐기</button>
          <p v-if="cannotScrap" class="small muted">{{ cannotScrap }}</p>
        </div>
        <button class="btn wide" type="button" @click="dialog = 'HOLD'">{{ held ? '보류 사유 추가' : '보류' }}</button>
      </div>
    </div>
  </section>

  <ReasonDialog
    v-if="active"
    :title="active.title"
    :label="active.label"
    :confirm="active.confirm"
    :danger="active.danger"
    :submit="submit"
    @close="dialog = null"
    @conflict="emit('changed')"
  >
    <p class="sub">{{ active.text }}</p>
  </ReasonDialog>
</template>

<style scoped>
.inspection {
  display: grid;
  gap: 8px;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--hairline);
}
fieldset {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
  margin: 4px 0;
  padding: 0;
  border: 0;
}
fieldset label {
  display: flex;
  align-items: center;
  gap: 8px;
}
fieldset input {
  width: 16px;
  height: 16px;
  margin: 0;
  accent-color: var(--accent);
}
.blocked {
  color: var(--text-3);
}
.decisions {
  display: grid;
  gap: 12px;
}
.decisions p {
  margin-top: 4px;
}
</style>
