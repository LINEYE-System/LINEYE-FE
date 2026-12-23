<script setup>
import { computed, ref, watch } from 'vue'
import { Check, Minus, X } from '@lucide/vue'
import { api } from '@/api'
import CommandDialog from '@/components/CommandDialog.vue'
import ListState from '@/components/ListState.vue'
import LiveStatus from '@/components/LiveStatus.vue'
import MachineState from '@/components/MachineState.vue'
import PageHeader from '@/components/PageHeader.vue'
import StatusTag from '@/components/StatusTag.vue'
import { useCommands } from '@/composables/useCommands'
import { POLL, usePolling } from '@/composables/usePolling'
import { session } from '@/composables/useSession'
import { METRICS, measure } from '@/lib/format'
import { COMMAND, TEST_STATUS } from '@/lib/labels'
import { commandBlocker } from '@/lib/machine'
import { testChecks } from '@/lib/testRun'
import { fullTime, today } from '@/lib/time'

const props = defineProps({
  machineId: { type: String, required: true },
  testSessionId: { type: String, required: true }
})
const isQuality = session.user.role === 'QUALITY'

const state = usePolling(
  async () => {
    const [test, machine] = await Promise.all([api.testSession(props.machineId, props.testSessionId), api.machine(props.machineId)])
    return { ...test, machine }
  },
  { interval: (data) => (['PENDING', 'RUNNING'].includes(data?.status) ? POLL.progress : POLL.live) }
)
const test = computed(() => state.data)
const { pending } = useCommands(props.machineId)
watch(pending, (current, before) => before && !current && state.reload({ quiet: true }))

const summary = computed(() => {
  const { status, completedCount, targetCount, eligibleForResume } = test.value
  return {
    PENDING: '설비가 시험을 시작하기를 기다리는 중입니다.',
    RUNNING: `${targetCount}건 중 ${completedCount}건을 체결했습니다.`,
    PASSED: eligibleForResume
      ? '모든 조건을 충족했습니다. 재가동은 품질관리 담당자가 따로 결정합니다.'
      : '모든 조건을 충족했지만 지금은 재가동 근거로 쓸 수 없습니다. 시험이 끝난 뒤 새 경보가 났으면 다시 시험해야 합니다.',
    FAILED: '충족하지 못한 조건이 있어 재가동할 수 없습니다. 설비를 더 점검한 뒤 다시 시험하세요.',
    CANCELLED: '시험이 끝나기 전에 중단되어 재가동 근거로 쓸 수 없습니다.'
  }[status]
})
const metrics = Object.entries(METRICS)
const runList = computed(() => {
  const { startedAt, endedAt } = test.value.session
  return { path: '/runs', query: { mode: 'TEST', machineId: props.machineId, from: today(startedAt), to: today(endedAt ?? Date.now()) } }
})

const canResume = computed(
  () => isQuality && !pending.value && !commandBlocker('RESUME', test.value.machine, { passed: test.value.eligibleForResume })
)
const resuming = ref(false)
</script>

<template>
  <PageHeader :title="`시험 가동 #${testSessionId}`" :back="{ to: `/machines/${machineId}/tests`, label: `설비 ${machineId} 시험 가동` }">
    <template #beside><StatusTag v-if="test" :of="TEST_STATUS" :value="test.status" /></template>
    <LiveStatus :state="state" />
    <template v-if="test" #meta>
      <span>대응 건 <RouterLink :to="`/alerts/${test.session.alertId}`" class="link num">#{{ test.session.alertId }}</RouterLink></span>
      <span>시작 <span class="num">{{ fullTime(test.session.startedAt) }}</span></span>
      <span>종료 <span class="num">{{ fullTime(test.session.endedAt) }}</span></span>
    </template>
  </PageHeader>

  <ListState :state="state" :rows="8" :class="{ card: !test }">
    <div class="split">
      <div class="stack">
        <section class="card card-pad">
          <p role="status">{{ summary }}</p>
          <div
            class="cells"
            role="progressbar"
            aria-label="시험 진행"
            :aria-valuenow="test.completedCount"
            aria-valuemin="0"
            :aria-valuemax="test.targetCount"
          >
            <span v-for="n in test.targetCount" :key="n" :class="{ done: n <= test.completedCount }" />
          </div>
          <dl class="counts">
            <div><dt>완료</dt><dd>{{ test.completedCount }}<small>/ {{ test.targetCount }}건</small></dd></div>
            <div><dt>OK</dt><dd>{{ test.okCount }}<small>건</small></dd></div>
            <div><dt>SPC 이상</dt><dd :class="{ warn: test.spcAbnormalCount }">{{ test.spcAbnormalCount }}<small>건</small></dd></div>
            <div><dt>미평가</dt><dd>{{ test.unevaluatedCount }}<small>건</small></dd></div>
          </dl>
        </section>

        <section class="card">
          <div class="card-head pad">
            <h2>조치 전후 비교</h2>
            <RouterLink v-if="test.session.startedAt" :to="runList" class="link small">시험 체결 이력 보기</RouterLink>
          </div>
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th scope="col">평균</th><th scope="col" class="right">조치 전 생산</th><th scope="col" class="right">시험 가동</th></tr></thead>
              <tbody>
                <tr v-for="[key, { label, field }] in metrics" :key="key">
                  <th scope="row">{{ label }}</th>
                  <td class="right">{{ measure(key, test.beforeAfter?.[field]?.before) }}</td>
                  <td class="right">{{ measure(key, test.beforeAfter?.[field]?.after) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <div class="stack">
        <section class="card card-pad">
          <div class="card-head"><h2>통과 조건</h2></div>
          <ul class="checks">
            <li v-for="check in testChecks(test)" :key="check.name">
              <component
                :is="check.passed === null ? Minus : check.passed ? Check : X"
                :size="18"
                :stroke-width="1.75"
                :class="check.passed === null ? 'muted' : check.passed ? 'ok' : 'bad'"
                aria-hidden="true"
              />
              <span>
                {{ check.name }}<span class="sr-only">: {{ check.passed === null ? '확인 전' : check.passed ? '충족' : '미충족' }}</span>
                <span class="small muted">{{ check.detail }}</span>
              </span>
            </li>
          </ul>
        </section>

        <section class="card card-pad">
          <div class="card-head"><h2>설비 상태</h2></div>
          <div class="todo">
            <p><MachineState :machine="test.machine" /></p>
            <p v-if="pending" class="note" role="status">{{ COMMAND[pending.command].label }} 명령의 설비 응답을 기다리는 중입니다.</p>
            <button v-if="canResume" class="btn primary wide" type="button" @click="resuming = true">재가동 요청</button>
            <RouterLink v-if="isQuality" :to="`/machines/${machineId}/control`" class="btn wide">설비 제어로 이동</RouterLink>
          </div>
        </section>
      </div>
    </div>
  </ListState>

  <CommandDialog
    v-if="resuming"
    :machine="test.machine"
    command="RESUME"
    :link="{ alertId: test.session.alertId, testSessionId }"
    @close="resuming = false"
    @conflict="state.reload({ quiet: true })"
  />
</template>

<style scoped>
.split {
  grid-template-columns: minmax(0, 1fr) 320px;
}
.cells {
  display: flex;
  gap: 4px;
  margin: 16px 0 20px;
}
.cells span {
  flex: 1;
  height: 12px;
  border-radius: 2px;
  background: var(--rail);
  transition: background-color var(--fast) var(--ease);
}
.cells .done {
  background: var(--chart-ink);
}
.counts {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}
.counts dt {
  color: var(--text-2);
  font-size: 13px;
  line-height: 20px;
}
.counts dd {
  font-size: 24px;
  line-height: 32px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.counts small {
  margin-left: 4px;
  color: var(--text-2);
  font-size: 14px;
  font-weight: 400;
}
.pad {
  margin: 0;
  padding: 20px 24px 8px;
}
.checks {
  display: grid;
  gap: 12px;
  font-size: 14px;
  line-height: 20px;
}
.checks li {
  display: grid;
  grid-template-columns: 18px 1fr;
  gap: 8px;
}
.checks .small {
  display: block;
}
.todo {
  display: grid;
  gap: 8px;
}
@media (max-width: 1100px) {
  .split {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 560px) {
  .counts {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
