// 설비가 보고한 상태로 연결 여부와 보낼 수 있는 명령을 판단한다. 안내용이고, 명령을 받을지는 서버가 다시 검사한다.

// 설비는 1초마다 서버에 명령을 확인하러 온다. 이보다 오래 소식이 없으면 연결이 끊긴 것으로 본다. 기준은 설계에서 미정이다(D11)
const SILENT_MS = 30_000

export const isConnected = ({ lastSeenAt }, now = Date.now()) => Boolean(lastSeenAt) && now - new Date(lastSeenAt) < SILENT_MS

/**
 * 이 명령을 지금 보낼 수 없는 이유. 보낼 수 있으면 null이다. 명세 A32의 조건과 같다.
 * incident는 이 설비의 진행 중인 대응 건, passed는 재가동 근거로 쓸 수 있는 시험 가동(eligibleForResume)이 있는지다.
 */
export function commandBlocker(command, { reportedState }, { incident = null, passed = false } = {}) {
  const running = ['RUNNING', 'TEST_RUNNING'].includes(reportedState)
  if (command === 'STOP') return running ? null : '가동 중인 설비만 중단할 수 있습니다.'
  if (running) return '이미 가동 중입니다.'
  if (command === 'START') return reportedState === 'STOPPED' ? null : '이상 정지한 설비는 시험 가동을 통과한 뒤 재가동해야 합니다.'
  if (command === 'RESUME') return passed ? null : '마지막 경보 뒤에 통과한 시험 가동이 있어야 합니다.'
  if (reportedState !== 'FAULT_STOPPED') return '이상 정지한 설비만 시험 가동할 수 있습니다.'
  return incident?.status === 'REVIEWED' ? null : '조치 보고가 승인된 대응 건이 있어야 합니다.'
}
