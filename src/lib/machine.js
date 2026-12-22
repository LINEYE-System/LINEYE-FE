// 설비가 보고한 상태로 연결 여부, 보낼 수 있는 명령, 보낸 명령의 결과를 판단한다.
// 안내용이다. 명령을 받을지는 서버가 다시 검사한다.

// 설비는 1초마다 서버에 명령을 확인하러 온다. 이보다 오래 소식이 없으면 연결이 끊긴 것으로 본다. 기준은 설계에서 미정이다(D11)
const SILENT_MS = 30_000

export const isConnected = ({ lastSeenAt }, now = Date.now()) => Boolean(lastSeenAt) && now - new Date(lastSeenAt) < SILENT_MS

/** 이 명령을 지금 보낼 수 없는 이유. 보낼 수 있으면 null이다. 서버의 MachineCommandService와 같은 규칙이다 */
export function commandBlocker(command, { reportedState }) {
  const running = ['RUNNING', 'TEST_RUNNING'].includes(reportedState)
  if (command === 'STOP') return running ? null : '가동 중인 설비만 중단할 수 있습니다.'
  if (reportedState === 'STOPPED') return null
  return running ? '이미 가동 중입니다.' : '이상 정지한 설비는 바로 가동할 수 없습니다. 조치하고 시험 가동을 통과해야 합니다.'
}

const EXPECTED = { START: 'RUNNING', STOP: 'STOPPED' }

/**
 * 보낸 명령의 결과. 명령 하나를 조회하는 API(A37)가 없어 설비가 그 뒤에 보고한 상태로 판단한다.
 * 설비가 명령에 응답할 때마다 version이 1 오른다. 둘 이상 올랐으면 다른 명령이 섞여 이 명령의 결과를 알 수 없다.
 */
export function commandResult({ command, version }, machine) {
  if (machine.version === version) return 'PENDING'
  if (machine.reportedState === EXPECTED[command]) return 'APPLIED'
  return machine.version === version + 1 ? 'FAILED' : 'UNKNOWN'
}
