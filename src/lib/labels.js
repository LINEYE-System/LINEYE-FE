// 서버 값과 화면 말의 대응표. tone은 StatusTag와 설비 표시등의 색이다.
export const MACHINE_STATE = {
  RUNNING: { label: '가동', tone: 'ok' },
  STOPPED: { label: '정지', tone: 'idle' },
  FAULT_STOPPED: { label: '이상 정지', tone: 'bad' },
  TEST_RUNNING: { label: '시험 가동', tone: 'info' }
}

/** 체결 한 번의 네 단계. key는 설비가 보내는 이름이다 */
export const STAGES = [
  { key: 'Finding', label: '위치 탐색' },
  { key: 'Thread forming', label: '나사산 성형' },
  { key: 'Pre-tightening', label: '예비 체결' },
  { key: 'Tightening', label: '최종 체결' }
]

export const COMMAND = {
  START: { label: '가동 시작', text: '설비가 정규 생산을 시작합니다.' },
  STOP: { label: '가동 중단', text: '만들고 있는 제품의 체결을 끝낸 뒤 멈춥니다. 시험 가동 중이면 시험도 중단됩니다.' },
  TEST: { label: '시험 가동', text: '조치가 효과가 있었는지 정해진 횟수만큼 시험으로 체결합니다. 시험 제품은 생산 통계에 넣지 않습니다.' },
  RESUME: { label: '재가동', text: '통과한 시험 가동을 근거로 정규 생산을 다시 시작합니다. 제품 보류는 풀리지 않습니다.' }
}

export const COMMAND_STATUS = {
  PENDING: { label: '설비 응답 대기', tone: 'info' },
  APPLIED: { label: '적용됨', tone: 'ok' },
  FAILED: { label: '적용 안 됨', tone: 'bad' },
  TIMED_OUT: { label: '응답 시간 초과', tone: 'warn' }
}

export const TEST_STATUS = {
  PENDING: { label: '시작 대기', tone: 'idle' },
  RUNNING: { label: '진행 중', tone: 'info' },
  PASSED: { label: '통과', tone: 'ok' },
  FAILED: { label: '실패', tone: 'bad' },
  CANCELLED: { label: '중단', tone: 'idle' }
}

export const INCIDENT_STATUS = {
  NEW: { label: '미접수', tone: 'bad' },
  IN_PROGRESS: { label: '조치 중', tone: 'warn' },
  SUBMITTED: { label: '검토 대기', tone: 'info' },
  REJECTED: { label: '반려', tone: 'bad' },
  REVIEWED: { label: '보고 승인', tone: 'ok' },
  CLOSED: { label: '종료', tone: 'idle' }
}

export const RESPONSE_STATUS = {
  DRAFT: { label: '작성 중', tone: 'idle' },
  SUBMITTED: { label: '검토 대기', tone: 'info' },
  APPROVED: { label: '승인', tone: 'ok' },
  REJECTED: { label: '반려', tone: 'bad' }
}

export const PRODUCT_STATUS = {
  WAITING: { label: '평가 전', tone: 'idle' }, // 좌우 체결이나 SPC 평가가 끝나지 않았다
  READY: { label: '승인 가능', tone: 'info' },
  HOLD: { label: '보류', tone: 'warn' },
  APPROVED: { label: '사용 승인', tone: 'ok' },
  SCRAPPED: { label: '폐기', tone: 'bad' }
}

export const INSPECTION_RESULT = {
  PASS: { label: '적합', tone: 'ok' },
  FAIL: { label: '부적합', tone: 'bad' },
  INCONCLUSIVE: { label: '판단 불가', tone: 'warn' }
}

export const QUALITY_EVENT = {
  AUTO_HOLD: '자동 보류',
  MANUAL_HOLD: '수동 보류',
  READY: '좌우 체결 완료',
  INSPECT: '외부 검사 기록',
  APPROVE: '사용 승인',
  SCRAP: '폐기'
}

export const ALERT_TYPE = {
  NOK: { label: 'NOK', tone: 'bad' },
  SPC: { label: 'SPC 이상', tone: 'warn' },
  NOT_EVALUATED: { label: '미평가', tone: 'idle' }
}

export const SPC_STATUS = {
  NORMAL: { label: '정상', tone: 'plain' },
  ABNORMAL: { label: '이상', tone: 'warn' },
  NOT_EVALUATED: { label: '미평가', tone: 'idle' }
}

export const ANALYSIS_STATUS = {
  PENDING: { label: '분석 중', tone: 'info' },
  SUCCESS: { label: '완료', tone: 'plain' },
  FAILED: { label: '실패', tone: 'bad' }
}

export const ROLE = { PRODUCTION: '생산 담당자', QUALITY: '품질관리 담당자' }
export const POSITION = { L: '좌측', R: '우측' }
export const MODE = { PRODUCTION: '정규 생산', TEST: '시험 가동' }

/** 산출물에 정한 가상 설비 8대. 설비 목록(A02)을 받기 전에만 쓴다. 화면에서는 useMachines의 machineIds를 쓴다 */
export const MACHINE_IDS = ['M01', 'M02', 'M03', 'M04', 'M05', 'M06', 'M07', 'M08']

export const optionsOf = (map) => Object.entries(map).map(([value, { label }]) => ({ value, label }))
