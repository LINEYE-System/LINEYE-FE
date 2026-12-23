<script setup>
import { computed, ref, watch } from 'vue'
import { api } from '@/api'
import CommandDialog from '@/components/CommandDialog.vue'
import CommandHistory from '@/components/CommandHistory.vue'
import ListState from '@/components/ListState.vue'
import MachineHeader from '@/components/MachineHeader.vue'
import MachineState from '@/components/MachineState.vue'
import { useCommands } from '@/composables/useCommands'
import { useNow } from '@/composables/useNow'
import { useOpenIncidents } from '@/composables/useOpenIncidents'
import { POLL, usePolling } from '@/composables/usePolling'
import { session } from '@/composables/useSession'
import { COMMAND, INCIDENT_STATUS } from '@/lib/labels'
import { commandBlocker, isConnected } from '@/lib/machine'
import { fullTime } from '@/lib/time'

const props = defineProps({ machineId: { type: String, required: true } })
const isQuality = session.user.role === 'QUALITY'
const now = useNow()

const state = usePolling(() => api.machine(props.machineId), { interval: POLL.live })
const connected = computed(() => isConnected(state.data, now.value))
const { history, pending } = useCommands(props.machineId)

// 대응 건이 끝나지 않은 설비는 시험 가동을 통과해야 다시 가동할 수 있다
const { state: openState, items: open } = useOpenIncidents()
if (openState.data) openState.reload({ quiet: true }) // 15초마다 받는 목록이라, 방금 승인하고 넘어왔으면 예전 상태가 남아 있다
const incident = computed(() => open.value.find((i) => i.machineId === props.machineId) ?? null)
const tests = usePolling(
  async () => (incident.value ? (await api.testSessions(props.machineId, { alertId: incident.value.id, size: 100 })).items : []),
  { interval: POLL.live, source: () => incident.value?.id }
)
// 명령 결과가 나오면 다음 주기를 기다리지 않고 다시 받는다
watch(pending, (current, before) => {
  if (before && !current) for (const query of [state, tests]) query.reload({ quiet: true })
})
const testing = computed(() => tests.data?.find((test) => ['PENDING', 'RUNNING'].includes(test.status)))
const basis = computed(() => tests.data?.find((test) => test.eligibleForResume))
/** 시험을 했을 수 있는데 결과를 받지 못했다 */
const unknown = computed(() => incident.value?.status === 'REVIEWED' && Boolean(tests.error) && !tests.data)
const blockerOf = (command) =>
  commandBlocker(command, state.data, { incident: incident.value, passed: unknown.value ? null : Boolean(basis.value) })

const waited = computed(() => Math.max(0, Math.round((now.value - new Date(pending.value.requestedAt)) / 1000)))
const asking = ref(null) // 확인 창을 연 명령
function refresh() {
  for (const query of [state, openState]) query.reload({ quiet: true })
}
</script>

<template>
  <MachineHeader :machine-id="machineId" tab="control" :state="state" :machine="state.data" />
  <ListState :state="state" :rows="8">
    <div class="stack">
      <section class="card card-pad current">
        <div>
          <p class="small muted">설비가 보고한 상태</p>
          <p class="state"><MachineState :machine="state.data" /></p>
          <p class="small muted">마지막 통신 <span class="num">{{ fullTime(state.data.lastSeenAt) }}</span></p>
        </div>
        <div v-if="pending" class="note waiting" role="status">
          <strong>{{ COMMAND[pending.command].label }} 명령의 응답을 기다리는 중입니다 <span class="num" aria-live="off">({{ waited }}초)</span></strong>
          <p v-if="connected">설비가 답하기 전까지 상태는 바뀌지 않고, 다른 명령도 보낼 수 없습니다.</p>
          <p v-else>설비와 연결이 끊겨 있습니다. 다시 연결되면 설비가 명령을 가져가 실행하고, 그때까지 다른 명령은 보낼 수 없습니다.</p>
        </div>
        <ul v-else-if="incident" class="related small sub">
          <li>
            진행 중인 <RouterLink :to="`/alerts/${incident.id}`" class="link num">대응 건 #{{ incident.id }}</RouterLink> ({{ INCIDENT_STATUS[incident.status].label }})
          </li>
          <li v-if="testing">
            진행 중인 <RouterLink :to="`/machines/${machineId}/tests/${testing.id}`" class="link num">시험 가동 #{{ testing.id }}</RouterLink>
            <span class="num"> ({{ testing.completedCount }} / {{ testing.targetCount }}건)</span>
          </li>
          <li v-else-if="basis">
            재가동 근거 <RouterLink :to="`/machines/${machineId}/tests/${basis.id}`" class="link num">시험 가동 #{{ basis.id }}</RouterLink> (통과)
          </li>
          <li v-else-if="unknown">
            시험 결과는 <RouterLink :to="{ path: '/runs', query: { mode: 'TEST', machineId } }" class="link">체결 이력</RouterLink>에서 볼 수 있습니다
          </li>
        </ul>
      </section>

      <section class="card">
        <div class="head">
          <h2>명령</h2>
          <p v-if="!isQuality" class="small muted">설비 명령은 품질관리 담당자만 보낼 수 있습니다. 여기서는 상태만 볼 수 있습니다.</p>
        </div>
        <ul class="commands">
          <li v-for="(item, command) in COMMAND" :key="command">
            <div>
              <h3>{{ item.label }}</h3>
              <p class="small sub">{{ item.text }}</p>
              <p v-if="blockerOf(command)" class="small muted">{{ blockerOf(command) }}</p>
              <p v-else-if="command === 'START' && unknown" class="small muted">시험 결과를 받지 못했습니다. 요청하면 서버가 통과했는지 확인합니다.</p>
            </div>
            <button
              v-if="isQuality"
              class="btn"
              :class="{ danger: command === 'STOP' }"
              type="button"
              :disabled="Boolean(pending || blockerOf(command))"
              @click="asking = command"
            >
              {{ item.label }} 요청
            </button>
          </li>
        </ul>
      </section>

      <CommandHistory v-if="isQuality" :history="history" />
    </div>
  </ListState>

  <CommandDialog
    v-if="asking"
    :machine="state.data"
    :command="asking"
    @close="asking = null"
    @conflict="refresh"
  />
</template>

<style scoped>
.current {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px 32px;
}
.state {
  font-size: 20px;
  line-height: 32px;
  font-weight: 600;
}
.waiting strong {
  color: var(--text);
  font-weight: 600;
}
.related {
  display: grid;
  gap: 4px;
}
.head {
  padding: 20px 24px 12px;
}
.commands li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 24px;
  padding: 16px 24px;
  border-top: 1px solid var(--hairline);
}
.commands li > div {
  flex: 1 1 320px;
}
.commands .btn {
  min-width: 136px;
}
</style>
