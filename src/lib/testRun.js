// 시험 가동(A38)의 통과 조건을 화면에 보여 줄 모양으로 만든다. 통과 여부는 서버가 정한 status를 쓴다.

/**
 * 조건별 결과 { name, passed, detail }. passed가 null이면 아직 확인하기 전이다.
 * 서버가 checks를 주면 그대로 쓰고, 비어 있으면 건수로 알 수 있는 조건만 만든다.
 */
export function testChecks({ checks, status, targetCount, completedCount, okCount, spcAbnormalCount, unevaluatedCount }) {
  if (checks?.length) return checks
  const ended = !['PENDING', 'RUNNING'].includes(status)
  const finished = completedCount >= targetCount
  const check = (name, bad, detail) => ({ name, passed: bad ? false : finished ? true : null, detail })
  return [
    { name: `${targetCount}건 모두 체결`, passed: finished || (ended ? false : null), detail: `${completedCount}건 완료` },
    check('장비 판정 모두 OK', completedCount - okCount, `NOK ${completedCount - okCount}건`),
    check('SPC 이상 없음', spcAbnormalCount, `이상 ${spcAbnormalCount}건`),
    check('평가하지 못한 작업 없음', unevaluatedCount, `미평가 ${unevaluatedCount}건`)
  ]
}
