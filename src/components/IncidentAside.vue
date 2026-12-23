<script setup>
// 지금 이 사용자가 할 일, 설비 상태, 종료까지 남은 조건. 대응 건의 버튼은 서버가 준 allowedActions로만 켠다.
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Check, Circle, CircleHelp } from '@lucide/vue'
import { api } from '@/api'
import CommandDialog from './CommandDialog.vue'
import MachineState from './MachineState.vue'
import ReasonDialog from './ReasonDialog.vue'
import { useAction } from '@/composables/useAction'
import { useCommands } from '@/composables/useCommands'
import { session } from '@/composables/useSession'
import { toast } from '@/composables/useToast'
import { nextStep, recoveryBasis } from '@/lib/incident'
import { COMMAND, ROLE } from '@/lib/labels'
import { commandBlocker } from '@/lib/machine'

const props = defineProps({ detail: { type: Object, required: true } })
const emit = defineEmits(['changed'])
const router = useRouter()

const incident = computed(() => props.detail.incident)
const can = (action) => props.detail.allowedActions.includes(action)
const dialog = ref(null)

const { pending } = useCommands(incident.value.machineId)
const canStop = computed(() => session.user.role === 'QUALITY' && !pending.value && !commandBlocker('STOP', props.detail.machine))
const stopping = ref(false)
/** 조치가 승인된 뒤 멈춰 있는 설비는 시험 가동을 통과해야 다시 가동한다. 두 명령은 제어 화면에서 보낸다 */
const recovery = computed(() => {
  const { machine, tests } = props.detail
  if (session.user.role !== 'QUALITY' || pending.value || commandBlocker('TEST', machine, { incident: incident.value })) return null
  if (!tests) return '설비 제어로 이동'
  const passed = tests.some((test) => test.eligibleForResume)
  const next = commandBlocker('START', machine, { incident: incident.value, passed }) ? 'TEST' : 'START'
  return `제어 화면에서 ${COMMAND[next].label}`
})
watch(pending, (current, before) => before && !current && emit('changed'))

const claim = useAction(
  async () => {
    await api.claimIncident(incident.value.id, { version: incident.value.version })
    toast('접수했습니다. 이 대응 건의 담당자가 되었습니다.')
    emit('changed')
  },
  { onConflict: () => emit('changed') }
)

/** 역할과 상태에 맞는 다음 행동 하나 */
const primary = computed(() => {
  const { responses, allowedActions } = props.detail
  if (allowedActions.includes('REVIEW_RESPONSE')) {
    const submitted = responses.find((r) => r.status === 'SUBMITTED')
    return submitted && { label: '조치 보고 검토', to: `/reviews/${submitted.id}` }
  }
  if (allowedActions.includes('WRITE_RESPONSE')) {
    return { label: '조치 기록 작성', to: { path: '/responses/new', query: { alertId: incident.value.id } } }
  }
  const mine = responses.find((r) => r.authorId === session.user.id && ['DRAFT', 'REJECTED'].includes(r.status))
  if (mine && incident.value.assigneeId === session.user.id) {
    return { label: mine.status === 'DRAFT' ? '작성 중인 기록 이어 쓰기' : '반려 사유 확인 후 수정', to: `/responses/${mine.id}` }
  }
  return null
})
const waiting = computed(() => {
  const step = nextStep(incident.value.status)
  if (!step) return '종료된 대응 건입니다. 기록만 볼 수 있습니다.'
  const who = step.role === 'PRODUCTION' && incident.value.assigneeName ? incident.value.assigneeName : ROLE[step.role]
  return `${who} 차례입니다. 다음 단계는 ${step.label}입니다.`
})
const hasAction = computed(() => can('CLAIM') || can('CLOSE') || primary.value)

const conditions = computed(() => {
  const held = props.detail.linked.filter((p) => p.status === 'HOLD').length
  const basis = recoveryBasis(props.detail)
  const unknown = !basis && !props.detail.tests // 시험 가동 결과를 받지 못했다
  return [
    { label: '조치 보고 승인', met: ['REVIEWED', 'CLOSED'].includes(incident.value.status) },
    {
      label: '마지막 경보 뒤 시험 가동 통과 또는 생산 지속 판단',
      met: unknown ? null : Boolean(basis), // null은 화면에서 알 수 없다는 뜻이다
      note: unknown ? '시험 가동 결과를 받지 못했습니다. 종료를 요청하면 서버가 확인합니다.' : basis
    },
    { label: '보류 제품 처리', met: held === 0, link: held ? `${held}개 남음` : '' }
  ]
})

const dialogs = {
  CLOSE: {
    title: '대응 건을 종료할까요?',
    label: '종료 사유',
    confirm: '종료',
    text: '종료하면 되돌릴 수 없습니다. 이후에 나는 경보는 새 대응 건으로 묶입니다.',
    submit: async (reason) => {
      await api.closeIncident(incident.value.id, { version: incident.value.version, reason })
      toast('대응 건을 종료했습니다.')
      emit('changed')
    }
  },
  CONTINUE: {
    title: '생산 지속 판단',
    label: '판단 근거',
    confirm: '판단 기록',
    text: '경보에도 생산을 계속하기로 한 근거를 남깁니다. 설비 상태와 제품 보류는 바뀌지 않습니다.',
    submit: async (reason) => {
      await api.continueProduction(incident.value.id, { version: incident.value.version, reason })
      toast('생산 지속 판단을 기록했습니다.')
      emit('changed')
    }
  }
}
const active = computed(() => dialogs[dialog.value])
const openProducts = () => router.replace({ query: { tab: 'products' } })
</script>

<template>
  <aside class="stack aside" aria-label="할 일과 종료 조건">
    <section class="card card-pad">
      <div class="card-head"><h2>지금 할 일</h2></div>
      <div class="todo">
        <p v-if="!hasAction" class="sub">{{ waiting }}</p>
        <button v-if="can('CLAIM')" class="btn primary wide" type="button" :disabled="claim.busy" @click="claim.run()">
          {{ claim.busy ? '접수 중' : '접수하기' }}
        </button>
        <RouterLink v-if="primary" :to="primary.to" class="btn primary wide">{{ primary.label }}</RouterLink>
        <button v-if="can('CLOSE')" class="btn primary wide" type="button" @click="dialog = 'CLOSE'">대응 종료</button>
        <p v-if="claim.error" class="note is-bad" role="alert">{{ claim.error.message }}</p>
        <RouterLink
          v-if="can('ANALYZE')"
          :to="{ path: '/analysis', query: { machineId: incident.machineId, alertId: incident.id } }"
          class="btn wide"
        >
          AI 분석 요청
        </RouterLink>
        <button v-if="can('CONTINUE_PRODUCTION')" class="btn wide" type="button" @click="dialog = 'CONTINUE'">생산 지속 판단</button>
        <button v-if="can('LINK_PRODUCTS')" class="btn wide" type="button" @click="openProducts">영향 제품 연결</button>
      </div>
    </section>

    <section v-if="incident.status !== 'CLOSED'" class="card card-pad">
      <div class="card-head">
        <h2>설비 상태</h2>
        <RouterLink :to="`/machines/${incident.machineId}`" class="link small">{{ incident.machineId }} 보기</RouterLink>
      </div>
      <div v-if="detail.machine" class="todo">
        <p><MachineState :machine="detail.machine" /></p>
        <p v-if="pending" class="note" role="status">{{ COMMAND[pending.command].label }} 명령의 설비 응답을 기다리는 중입니다.</p>
        <button v-if="canStop" class="btn danger wide" type="button" @click="stopping = true">{{ COMMAND.STOP.label }}</button>
        <RouterLink v-if="recovery" :to="`/machines/${incident.machineId}/control`" class="btn wide">{{ recovery }}</RouterLink>
      </div>
      <p v-else class="small muted">설비 상태를 불러오지 못했습니다.</p>
    </section>

    <section v-if="incident.status !== 'CLOSED'" class="card card-pad">
      <div class="card-head"><h2>종료 조건</h2></div>
      <ul class="conditions">
        <li v-for="item in conditions" :key="item.label">
          <Check v-if="item.met" :size="18" :stroke-width="2" class="ok" aria-hidden="true" />
          <CircleHelp v-else-if="item.met === null" :size="18" :stroke-width="1.5" class="muted" aria-hidden="true" />
          <Circle v-else :size="18" :stroke-width="1.5" class="muted" aria-hidden="true" />
          <span>
            {{ item.label }}<span class="sr-only">: {{ item.met ? '충족' : item.met === null ? '확인 불가' : '남음' }}</span>
            <template v-if="item.link">, <RouterLink :to="{ query: { tab: 'products' } }" replace class="link">{{ item.link }}</RouterLink></template>
            <span v-if="item.note" class="small muted">{{ item.note }}</span>
          </span>
        </li>
      </ul>
    </section>
  </aside>

  <ReasonDialog
    v-if="active"
    :title="active.title"
    :label="active.label"
    :confirm="active.confirm"
    :submit="active.submit"
    @close="dialog = null"
    @conflict="emit('changed')"
  >
    <p class="sub">{{ active.text }}</p>
  </ReasonDialog>
  <CommandDialog v-if="stopping" :machine="detail.machine" command="STOP" @close="stopping = false" @conflict="emit('changed')" />
</template>

<style scoped>
.aside {
  position: sticky;
  top: 24px;
}
.todo {
  display: grid;
  gap: 8px;
}
.conditions {
  display: grid;
  gap: 12px;
  font-size: 14px;
  line-height: 20px;
}
.conditions li {
  display: grid;
  grid-template-columns: 18px 1fr;
  gap: 8px;
}
.conditions .small {
  display: block;
  margin-top: 4px;
}
@media (max-width: 1100px) {
  .aside {
    position: static;
    order: -1;
  }
}
</style>
