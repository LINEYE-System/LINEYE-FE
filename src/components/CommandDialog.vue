<script setup>
// 설비 명령을 보내는 확인 창. 제어 화면과 대응 건 상세가 같이 쓴다.
import { computed, watch } from 'vue'
import ReasonDialog from './ReasonDialog.vue'
import { useCommands } from '@/composables/useCommands'
import { useNow } from '@/composables/useNow'
import { COMMAND } from '@/lib/labels'
import { isConnected } from '@/lib/machine'

const props = defineProps({
  machine: { type: Object, required: true },
  command: { type: String, required: true },
  /** 이 명령의 근거인 대응 건과 시험 가동, { alertId, testSessionId } */
  link: { type: Object, default: () => ({}) }
})
const emit = defineEmits(['close', 'conflict'])

const { send } = useCommands(props.machine.id)
const now = useNow()
const connected = computed(() => isConnected(props.machine, now.value))
const item = COMMAND[props.command]

// 창을 열 때 본 version을 보낸다. 사유를 쓰는 동안 설비가 바뀌었으면 서버가 409로 알려 주고, 새로 받은 version으로 다시 보낸다
let version = props.machine.version
let outdated = false
watch(
  () => props.machine,
  (machine) => {
    if (outdated) version = machine.version
    outdated = false
  }
)
const submit = (reason) => send({ command: props.command, reason, version, ...props.link })
function onConflict() {
  outdated = true
  emit('conflict')
}
</script>

<template>
  <ReasonDialog
    :title="`${machine.id} ${item.label}`"
    label="요청 사유"
    :confirm="`${item.label} 요청`"
    :danger="command === 'STOP'"
    :submit="submit"
    @close="emit('close')"
    @conflict="onConflict"
  >
    <p class="sub">{{ item.text }} 설비가 응답해야 상태가 바뀝니다.</p>
    <p v-if="link.alertId" class="small muted">대응 건 #{{ link.alertId }}{{ link.testSessionId ? `, 시험 가동 #${link.testSessionId}` : '' }}에 연결해 보냅니다.</p>
    <p v-if="!connected" class="note is-warn">지금은 설비와 연결이 끊겨 있습니다. 명령은 남아 있다가 설비가 다시 연결되면 실행됩니다.</p>
  </ReasonDialog>
</template>
