// 체결 라인에서 설비 한 대를 어떻게 보여 줄지 정한다. 3D 라인과 글자판이 같은 결과를 쓴다.
// 서버가 주지 않은 상태는 만들지 않는다.
import { metricNames } from './format'
import { MACHINE_STATE, POSITION, STAGES } from './labels'

const stageOf = (name) => STAGES.findIndex((stage) => stage.key === name)

/** 대응 건의 마지막 경보가 난 자리. run은 그 작업의 상세이고 NOK일 때만 있다 */
export function alertSpot({ alerts, runs }, run = null) {
  const last = alerts.at(-1)
  if (!last) return null
  const sideOf = (alert) => runs.find((r) => r.runId === alert.runId)?.position
  const same = alerts.filter((a) => a.runId === last.runId)
  return {
    runId: last.runId,
    productId: runs.find((r) => r.runId === last.runId)?.productId ?? null,
    side: sideOf(last) ?? null,
    types: same.map((a) => a.type),
    metrics: [...new Set(same.flatMap((a) => a.metrics))],
    stage: run?.steps.find((s) => s.result === 'NOK')?.name ?? null,
    occurredAt: last.occurredAt,
    counts: { L: alerts.filter((a) => sideOf(a) === 'L').length, R: alerts.filter((a) => sideOf(a) === 'R').length }
  }
}

/** '우측 예비 체결 NOK', '좌측 SPC 이상'처럼 이상이 난 자리를 한 줄로 쓴다. detail이면 벗어난 지표까지 쓴다 */
export function spotText({ side, types, metrics, stage }, { detail = false } = {}) {
  const names = detail && metrics.length ? `${metricNames(metrics)} ` : ''
  const what = types.includes('NOK')
    ? [STAGES[stageOf(stage)]?.label, 'NOK']
    : [names + (types.includes('SPC') ? 'SPC 이상' : '미평가')]
  return [POSITION[side], ...what].filter(Boolean).join(' ')
}

/**
 * 설비 한 대의 표시. incident는 이 설비의 열린 대응 건, spot은 alertSpot(), product는 마지막으로 받은 제품이고 모두 없을 수 있다.
 * 장면(scene/station.js)은 지금 몇 단계인지(step)도 그릴 수 있지만, 그것을 주는 API(A00b)가 아직 없어 비워 둔다.
 */
export function describeStation({ reportedState }, { connected, incident = null, spot = null, product = null }) {
  const { label, tone } = MACHINE_STATE[reportedState]
  const nok = reportedState === 'FAULT_STOPPED' || (spot?.types ?? incident?.alertTypes ?? []).includes('NOK')
  const halfway = Boolean(product?.leftResult) && !product.rightResult

  return {
    text: connected ? label : '연결 끊김',
    lamp: connected && tone !== 'idle' ? tone : null,
    working: connected && ['RUNNING', 'TEST_RUNNING'].includes(reportedState),
    // 설비는 제품마다 좌측을 먼저 체결한다. 좌측만 끝났으면 우측 차례다
    side: connected && reportedState === 'RUNNING' && halfway ? 'R' : null,
    step: -1,
    marks: product && { L: product.leftResult, R: product.rightResult },
    fault: incident && { side: spot?.side ?? null, tone: nok ? 'bad' : 'warn', step: stageOf(spot?.stage) },
    flash: incident?.status === 'NEW'
  }
}
