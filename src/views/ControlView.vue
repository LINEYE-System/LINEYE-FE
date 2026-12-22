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
import { POLL, usePolling } from '@/composables/usePolling'
import { session } from '@/composables/useSession'
import { COMMAND } from '@/lib/labels'
import { commandBlocker, isConnected } from '@/lib/machine'
import { fullTime } from '@/lib/time'

const props = defineProps({ machineId: { type: String, required: true } })
const isQuality = session.user.role === 'QUALITY'
const now = useNow()

const state = usePolling(() => api.machine(props.machineId), { interval: POLL.live })
const connected = computed(() => isConnected(state.data, now.value))
const { history, pending } = useCommands(props.machineId)
// 명령 결과가 나오면 다음 주기를 기다리지 않고 설비 상태를 다시 받는다
watch(pending, (current, before) => before && !current && state.reload({ quiet: true }))

const waited = computed(() => Math.max(0, Math.round((now.value - new Date(pending.value.requestedAt)) / 1000)))
// 오래 답이 없으면 버튼을 다시 연다. 아직 처리 중인 명령이 있으면 서버가 409로 막는다
const waiting = computed(() => Boolean(pending.value) && waited.value < 30)
const asking = ref(null)
</script>

<template>
  <MachineHeader :machine-id="machineId" tab="control" :state="state" />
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
          <p v-if="connected">설비가 적용했다고 답하기 전까지 상태는 바뀌지 않습니다.</p>
          <p v-else>설비와 연결이 끊겨 있습니다. 다시 연결되면 설비가 명령을 가져가 실행합니다.</p>
        </div>
      </section>

      <section class="card">
        <div class="head">
          <h2>명령</h2>
          <p v-if="!isQuality" class="small muted">설비 명령은 품질관리 담당자만 보낼 수 있습니다. 여기서는 상태만 볼 수 있습니다.</p>
        </div>
        <ul>
          <li v-for="(item, command) in COMMAND" :key="command">
            <div>
              <h3>{{ item.label }}</h3>
              <p class="small sub">{{ item.text }}</p>
              <p v-if="commandBlocker(command, state.data)" class="small muted">{{ commandBlocker(command, state.data) }}</p>
            </div>
            <button
              v-if="isQuality"
              class="btn"
              :class="{ danger: command === 'STOP' }"
              type="button"
              :disabled="waiting || Boolean(commandBlocker(command, state.data))"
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

  <CommandDialog v-if="asking" :machine="state.data" :command="asking" @close="asking = null" @conflict="state.reload({ quiet: true })" />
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
.head {
  padding: 20px 24px 12px;
}
li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 24px;
  padding: 16px 24px;
  border-top: 1px solid var(--hairline);
}
li > div {
  flex: 1 1 320px;
}
li .btn {
  min-width: 136px;
}
</style>
