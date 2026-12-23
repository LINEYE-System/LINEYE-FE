// 설비가 보고한 상태로 연결 여부와 보낼 수 있는 명령을 판단한다. 안내용이고, 명령을 받을지는 서버가 다시 검사한다.

// 설비는 1초마다 서버에 명령을 확인하러 온다. 이보다 오래 소식이 없으면 연결이 끊긴 것으로 본다. 기준은 설계에서 미정이다(D11)
const SILENT_MS = 30_000

export const isConnected = ({ lastSeenAt }, now = Date.now()) => Boolean(lastSeenAt) && now - new Date(lastSeenAt) < SILENT_MS

/**
 * 이 명령을 지금 보낼 수 없는 이유. 보낼 수 있으면 null이다. BE의 A32와 같은 규칙이다.
 * incident는 이 설비의 끝나지 않은 대응 건, passed는 마지막 경보 뒤에 통과한 시험 가동(eligibleForResume)이 있는지다.
 * 시험 결과를 받지 못했으면 passed는 null이고, 막지 않고 서버가 판단하게 한다.
 */
export function commandBlocker(command, { reportedState }, { incident = null, passed = null } = {}) {
  const running = ['RUNNING', 'TEST_RUNNING'].includes(reportedState)
  if (command === 'STOP') return running ? null : '가동 중인 설비만 중단할 수 있습니다.'
  if (running) return '이미 가동 중입니다.'

  const reviewed = incident?.status === 'REVIEWED'
  if (command === 'TEST') return reviewed ? null : '조치 보고가 승인된 대응 건이 있어야 합니다.'
  if (reportedState === 'FAULT_STOPPED') return '이상 정지한 설비는 시험 가동을 먼저 해야 합니다.'
  if (!incident || (reviewed && passed !== false)) return null
  return '이상 대응 중인 설비는 시험 가동을 통과해야 다시 가동할 수 있습니다.'
}
