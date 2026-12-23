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
 * 설비가 다시 생산해도 된다는 근거. 마지막 경보보다 뒤에 나온 것만 인정한다. 서버의 종료 조건(A10)과 같은 규칙이다.
 * tests는 이 대응 건의 시험 가동 목록이고, 받지 못했으면 null이다.
 */
export function recoveryBasis({ incident, productionDecisions, tests }) {
  const isLater = (time) => new Date(time) > new Date(incident.lastAt)
  if (tests?.some((test) => test.status === 'PASSED' && isLater(test.endedAt))) return '시험 가동 통과'
  if (productionDecisions.some((decision) => isLater(decision.decidedAt))) return '생산 지속 판단'
  return null
}

/** 접수 → 조치 보고 → 보고 검토 → 설비 확인 → 제품 처리 → 종료 */
export function progress({ incident, productionDecisions, tests, heldCount }) {
  const { status } = incident
  const reported = ['SUBMITTED', 'REVIEWED', 'CLOSED'].includes(status)
  const reviewed = ['REVIEWED', 'CLOSED'].includes(status)
  const closed = status === 'CLOSED'
  const basis = recoveryBasis({ incident, productionDecisions, tests })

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
      done: closed || Boolean(basis),
      detail: basis ?? (closed ? '확인됨' : tests ? '시험·지속 판단 전' : '시험 결과 모름')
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
