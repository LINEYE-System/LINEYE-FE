// 제품을 승인하거나 폐기할 수 없는 이유. 서버(ProductService)와 같은 규칙이고, 할 수 있으면 빈 문자열이다

export function approveBlock({ status, leftResult, rightResult }, latestInspection) {
  if (!leftResult || !rightResult) return '좌우 체결이 모두 끝나야 합니다.'
  if (status === 'WAITING') return 'SPC 평가가 끝나야 합니다.'
  if (status === 'HOLD' && latestInspection !== 'PASS') return '보류 제품은 최근 검사가 적합이어야 합니다.'
  return ''
}

export function scrapBlock({ status }, latestInspection) {
  if (status !== 'HOLD') return '보류한 뒤 검사 결과가 부적합이어야 합니다.'
  return latestInspection === 'FAIL' ? '' : '최근 검사가 부적합이어야 합니다.'
}
