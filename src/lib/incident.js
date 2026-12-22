// 대응 건이 지금 누구 차례인지, 종료까지 무엇이 남았는지 계산한다.
// 안내용이다. 실제로 할 수 있는지는 서버의 allowedActions와 409가 정한다.

const NEXT = {
  NEW: { role: 'PRODUCTION', label: '접수' },
  IN_PROGRESS: { role: 'PRODUCTION', label: '조치 기록 작성과 제출' },
  SUBMITTED: { role: 'QUALITY', label: '보고 검토' },
  REJECTED: { role: 'PRODUCTION', label: '수정 후 다시 제출' },
  REVIEWED: { role: 'QUALITY', label: '설비와 제품 확인 후 종료' }
}

export const nextStep = (status) => NEXT[status] ?? null

/**
 * 마지막 경보 뒤에 생산 지속 판단이 있는지. 그 전의 판단은 종료 근거가 되지 않는다.
 * 다른 근거인 시험 가동 통과는 조회 API(A39)가 아직 없어 화면에서 알 수 없고, 종료를 요청할 때 서버가 확인한다.
 */
export const hasContinueDecision = ({ incident, productionDecisions }) =>
  productionDecisions.some(({ decidedAt }) => new Date(decidedAt) > new Date(incident.lastAt))

/** 접수 → 조치 보고 → 보고 검토 → 설비 확인 → 제품 처리 → 종료 */
export function progress({ incident, productionDecisions, heldCount }) {
  const { status } = incident
  const reported = ['SUBMITTED', 'REVIEWED', 'CLOSED'].includes(status)
  const reviewed = ['REVIEWED', 'CLOSED'].includes(status)
  const closed = status === 'CLOSED'
  const decided = hasContinueDecision({ incident, productionDecisions })

  return [
    {
      key: 'claim',
      label: '접수',
      role: 'PRODUCTION',
      done: status !== 'NEW',
      detail: incident.assigneeName ? `담당 ${incident.assigneeName}` : '담당자 없음'
    },
    {
      key: 'report',
      label: '조치 보고',
      role: 'PRODUCTION',
      done: reported,
      detail: status === 'REJECTED' ? '반려, 재제출 필요' : reported ? '제출됨' : '작성 전'
    },
    {
      key: 'review',
      label: '보고 검토',
      role: 'QUALITY',
      done: reviewed,
      detail: reviewed ? '승인됨' : status === 'SUBMITTED' ? '검토 대기' : '제출 전'
    },
    {
      key: 'recover',
      label: '설비 확인',
      role: 'QUALITY',
      done: closed || decided,
      detail: decided ? '생산 지속 판단' : closed ? '확인됨' : '시험·지속 판단 전'
    },
    {
      key: 'products',
      label: '제품 처리',
      role: 'QUALITY',
      done: closed || heldCount === 0,
      detail: heldCount ? `보류 ${heldCount}개 남음` : '보류 없음'
    },
    {
      key: 'close',
      label: '종료',
      role: 'QUALITY',
      done: closed,
      detail: closed ? incident.closedByName : '앞 단계 완료 후'
    }
  ]
}

/** 지금 이 사용자가 움직여야 하는 대응 건인지. 생산은 미접수이거나 본인이 맡은 건만 해당한다 */
export function isMyTurn(incident, user) {
  if (!user || nextStep(incident.status)?.role !== user.role) return false
  return user.role === 'QUALITY' || incident.status === 'NEW' || incident.assigneeId === user.id
}
