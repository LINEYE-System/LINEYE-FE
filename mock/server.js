// 연습용 서버. BE에 아직 없는 API만 대신 답하고 나머지 요청은 실제 BE로 넘긴다. npm run dev:mock으로 켠다.
//   A04 SPC 관리도: BE의 체결 이력(A05)과 실제 기준값으로 계산한다
//   A32·A37 설비 명령, A38·A39 시험 가동: 꺼져 있는 가상 설비를 대신 움직인다. 켜져 있는 설비의 명령은 BE로 넘긴다
//     시험 가동은 통과로 끝난다. 요청 사유에 '실패'라고 쓰면 실패로 끝난다
// 여기서 바뀐 설비 상태와 시험 결과는 메모리에만 있어서 다시 켜면 처음으로 돌아간다.
import { isConnected } from '../src/lib/machine.js'
import { testChecks } from '../src/lib/testRun.js'

const API = '/api/v1'
const ACK_MS = 2_000 // 설비가 명령에 답하는 시간
const RUN_MS = 1_200 // 시험 체결 한 건
const TARGET = 10
const STAGES = ['Finding', 'Thread forming', 'Pre-tightening', 'Tightening']
const FIELDS = { FINAL_TORQUE: 'finalTorqueNm', FINAL_ANGLE: 'finalAngleDeg', TOTAL_TIME: 'totalTimeSec' }
/** 정상 체결 70건으로 구한 기준값 [중심, 이동범위 평균]. BE의 V4__spc_baseline.sql과 같다 */
const BASELINES = {
  L: { FINAL_TORQUE: [1.4046, 0.004203], FINAL_ANGLE: [99.325, 11.108696], TOTAL_TIME: [1.84, 0.111594] },
  R: { FINAL_TORQUE: [1.403743, 0.003942], FINAL_ANGLE: [73.957143, 9.456522], TOTAL_TIME: [1.72, 0.101449] }
}

/** 오류 응답. BE와 같은 모양이다 */
class Refusal extends Error {
  constructor(status, body) {
    super(body.message)
    Object.assign(this, { status, body })
  }
}
const refuse = (status, code, message) => new Refusal(status, { code, message, fieldErrors: [] })
const conflict = (message) => refuse(409, 'STATE_CONFLICT', message)
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
const kst = (time = Date.now()) => new Date(time + 9 * 3_600_000).toISOString().replace('Z', '+09:00')
const isRunning = ({ reportedState }) => ['RUNNING', 'TEST_RUNNING'].includes(reportedState)
const averages = (runs) =>
  Object.fromEntries(
    Object.values(FIELDS).map((field) => {
      const known = runs.map((run) => run[field]).filter((value) => value !== null)
      return [field, known.length ? known.reduce((sum, value) => sum + value, 0) / known.length : null]
    })
  )

// A04 -----------------------------------------------------------------------

function baselineOf(position, metric) {
  const [cl, mrMean] = BASELINES[position][metric]
  return { version: 2, cl, ucl: cl + 2.66 * mrMean, lcl: cl - 2.66 * mrMean, mrUcl: 3.267 * mrMean, mrLcl: 0 }
}

/** values는 작업 순서대로다. 측정값이나 바로 앞 측정값이 없으면 이동범위를 구하지 않는다 */
function evaluate(values, { ucl, lcl, mrUcl }) {
  return values.map((value, i) => {
    const before = values[i - 1] ?? null
    const mr = value === null || before === null ? null : Math.abs(value - before)
    return { value, mr, iSignal: value === null ? null : value > ucl || value < lcl, mrSignal: mr === null ? null : mr > mrUcl }
  })
}

async function spc({ id, query, ask }) {
  const { position, metric, from, to, limit = 100, mode = 'PRODUCTION' } = Object.fromEntries(query)
  if (!BASELINES[position]?.[metric]) throw refuse(400, 'INVALID_INPUT', '위치와 지표를 확인하세요.')
  const search = (page) => new URLSearchParams({ machineId: id, position, mode, size: 100, page, ...(from && { from }), ...(to && { to }) })
  const pages = await Promise.all(Array.from({ length: Math.ceil(limit / 100) }, (_, page) => ask(`/runs?${search(page)}`)))
  const runs = pages.flatMap((page) => page.items).slice(0, limit).reverse() // 최신순으로 받아 작업 순서로 바꾼다
  const baseline = baselineOf(position, metric)
  const points = evaluate(runs.map((run) => run[FIELDS[metric]]), baseline).map((point, i) => ({ runId: runs[i].runId, ...point }))
  return { baseline, points, evaluatedCount: points.filter((point) => point.value !== null).length }
}

// 꺼져 있는 가상 설비 -----------------------------------------------------------

const machines = new Map() // 연습용 서버가 맡은 설비
const commands = []
/** 최신순. 처음에 있는 것은 BE 시드에 든 M06의 시험 가동이다. 체결 기록이 없는 가상 결과라 조건과 전후 비교는 비워 둔다 */
const tests = [
  {
    id: '101',
    machineId: 'M06',
    alertId: '7',
    status: 'PASSED',
    startedAt: '2026-12-20T14:00:00+09:00',
    endedAt: '2026-12-20T14:05:00+09:00',
    runs: Array(TARGET).fill({ result: 'OK', spc: 'NORMAL' })
  }
]

/** BE가 준 설비 상태. 꺼져 있는 설비는 연습용 서버가 맡아 여기서 바뀐 상태로 돌려준다 */
function stateOf(real) {
  if (isConnected(real)) {
    machines.delete(real.id)
    return real
  }
  if (!machines.has(real.id)) machines.set(real.id, real)
  const machine = machines.get(real.id)
  const stage = STAGES[Math.floor(Date.now() / RUN_MS) % STAGES.length]
  return { ...machine, lastSeenAt: kst(), currentStage: isRunning(machine) ? stage : null }
}
function report(machine, reportedState) {
  Object.assign(machine, { reportedState, reportedAt: kst(), version: machine.version + 1 })
}

async function sendCommand({ id, body, ask }) {
  stateOf(await ask(`/machines/${id}`))
  const machine = machines.get(id)
  if (!machine) {
    if (['TEST', 'RESUME'].includes(body.command)) throw conflict('연습용 서버는 꺼져 있는 설비만 시험 가동할 수 있습니다. 가상 설비 프로그램을 끄고 다시 시도하세요.')
    return ask(`/machines/${id}/commands`, body) // 켜져 있는 설비는 BE와 실제로 통신한다
  }
  if (body.version !== machine.version) throw refuse(409, 'VERSION_CONFLICT', '다른 요청이 먼저 처리되었습니다.')
  if (commands.some((c) => c.machineId === id && c.status === 'PENDING')) throw conflict('이미 처리 중인 설비 명령이 있습니다.')
  await check(machine, body, ask)

  const command = {
    commandId: String(9001 + commands.length),
    machineId: id,
    command: body.command,
    status: 'PENDING',
    requestedAt: kst(),
    ackAt: null,
    reportedState: null,
    failureReason: null
  }
  commands.push(command)
  const test = body.command === 'TEST' ? await openTest(machine, body, ask) : null
  act(machine, command, body, test)
  return { commandId: command.commandId, status: command.status, ...(test && { testSessionId: test.id }) }
}

async function check(machine, { command, alertId, testSessionId }, ask) {
  if (command === 'STOP') {
    if (!isRunning(machine)) throw conflict('가동 중인 설비만 중단할 수 있습니다.')
    return
  }
  if (command === 'START' && machine.reportedState !== 'STOPPED') throw conflict('정지된 설비만 가동할 수 있습니다.')
  if (command === 'TEST') {
    const { incident } = await ask(`/alerts/${alertId}`)
    if (machine.reportedState !== 'FAULT_STOPPED') throw conflict('이상 정지한 설비만 시험 가동할 수 있습니다.')
    if (incident.machineId !== machine.id || incident.status !== 'REVIEWED') throw conflict('조치 보고가 승인된 대응 건이 있어야 합니다.')
  }
  if (command === 'RESUME') {
    const test = tests.find((t) => t.id === testSessionId && t.machineId === machine.id)
    if (isRunning(machine) || !test || !(await resumeRule(machine.id, ask))(test)) throw conflict('마지막 경보 뒤에 통과한 시험 가동이 있어야 합니다.')
  }
}

/** 설비가 명령을 받아 실행한다. 시험 가동이면 정해진 횟수를 체결하고 스스로 멈춘다 */
async function act(machine, command, body, test) {
  await wait(ACK_MS)
  const isFault = body.alertId || machine.reportedState === 'TEST_RUNNING' // 대응 건 때문에 멈추면 이상 정지다
  const state = { START: 'RUNNING', RESUME: 'RUNNING', TEST: 'TEST_RUNNING', STOP: isFault ? 'FAULT_STOPPED' : 'STOPPED' }[command.command]
  report(machine, state)
  Object.assign(command, { status: 'APPLIED', ackAt: machine.reportedAt, reportedState: state })

  const running = tests.find((t) => t.machineId === machine.id && t.status === 'RUNNING')
  if (command.command === 'STOP' && running) Object.assign(running, { status: 'CANCELLED', endedAt: machine.reportedAt })
  if (!test) return

  Object.assign(test, { status: 'RUNNING', startedAt: machine.reportedAt })
  for (let n = 1; n <= TARGET; n++) {
    await wait(RUN_MS)
    if (test.status !== 'RUNNING') return
    test.runs.push(tighten(n, body.reason.includes('실패')))
  }
  await wait(ACK_MS)
  if (test.status !== 'RUNNING') return
  report(machine, 'FAULT_STOPPED')
  const passed = test.runs.every((run) => run.result === 'OK' && run.spc === 'NORMAL')
  Object.assign(test, { status: passed ? 'PASSED' : 'FAILED', endedAt: machine.reportedAt })
}

/** 시험 체결 한 건. 실패 연습이면 8·9번째는 체결 시간이 길고 10번째는 끝까지 체결하지 못한다 */
function tighten(n, isFailing) {
  const drift = [0.2, -0.5, 0.6, -0.1, 0.4, -0.6, 0.1, 0.5, -0.3, 0][n - 1]
  const run = { result: 'OK', spc: 'NORMAL' }
  for (const [metric, field] of Object.entries(FIELDS)) {
    const [cl, mrMean] = BASELINES[n % 2 ? 'L' : 'R'][metric]
    run[field] = cl + drift * mrMean
  }
  if (isFailing && n >= 8) Object.assign(run, { totalTimeSec: run.totalTimeSec * 1.3, spc: 'ABNORMAL' })
  if (isFailing && n === 10) Object.assign(run, { result: 'NOK', spc: 'NOT_EVALUATED', finalTorqueNm: null, finalAngleDeg: null, totalTimeSec: null })
  return run
}

// A38, A39 ------------------------------------------------------------------

async function openTest(machine, { alertId }, ask) {
  const { items } = await ask(`/runs?machineId=${machine.id}&size=20`)
  const test = {
    id: String(200 + tests.length),
    machineId: machine.id,
    alertId,
    status: 'PENDING',
    startedAt: null,
    endedAt: null,
    runs: [],
    before: averages(items)
  }
  tests.unshift(test)
  return test
}

/** 시험이 재가동 근거가 되는지 판단하는 함수를 만든다. 마지막 경보보다 뒤에 통과했고, 그 뒤에 실패한 시험이 없어야 한다 */
async function resumeRule(machineId, ask) {
  const { items } = await ask(`/alerts?machineId=${machineId}&size=100`)
  const lastAt = Object.fromEntries(items.map((incident) => [incident.id, new Date(incident.lastAt)]))
  return ({ status, alertId, endedAt }) =>
    status === 'PASSED' &&
    new Date(endedAt) > lastAt[alertId] &&
    !tests.some((other) => other.alertId === alertId && other.status === 'FAILED' && new Date(other.endedAt) > new Date(endedAt))
}

const count = (test) => ({
  targetCount: TARGET,
  completedCount: test.runs.length,
  okCount: test.runs.filter((run) => run.result === 'OK').length,
  spcAbnormalCount: test.runs.filter((run) => run.spc === 'ABNORMAL').length,
  unevaluatedCount: test.runs.filter((run) => run.spc === 'NOT_EVALUATED').length
})

async function listTests({ id, query, ask }) {
  const page = Number(query.get('page') ?? 0)
  const size = Number(query.get('size') ?? 20)
  const found = tests.filter((test) => test.machineId === id && [null, '', test.alertId].includes(query.get('alertId')))
  const isEligible = await resumeRule(id, ask)
  const items = found.slice(page * size, (page + 1) * size).map((test) => {
    const { id, alertId, status, startedAt, endedAt } = test
    return { id, alertId, status, ...count(test), startedAt, endedAt, eligibleForResume: isEligible(test) }
  })
  return { items, page, size, total: found.length }
}

async function getTest({ id, sub, ask }) {
  const test = tests.find((t) => t.id === sub && t.machineId === id)
  if (!test) throw refuse(404, 'NOT_FOUND', '이 설비에 없는 시험 가동입니다.')
  const { alertId, status, startedAt, endedAt, runs, before } = test
  const reply = {
    session: { id: sub, alertId, startedAt, endedAt },
    status,
    ...count(test),
    checks: [],
    beforeAfter: {},
    eligibleForResume: (await resumeRule(id, ask))(test)
  }
  if (!before) return reply

  const after = averages(runs)
  for (const field of Object.values(FIELDS)) reply.beforeAfter[field] = { before: before[field], after: after[field] }
  const stopped = { name: '설비 정지 확인', passed: endedAt ? true : null, detail: endedAt ? '이상 정지로 보고' : '시험 뒤 확인' }
  reply.checks = [...testChecks(reply), stopped]
  return reply
}

// 요청 나누기 -----------------------------------------------------------------

const ROUTES = [
  ['GET', /^\/machines$/, async ({ ask }) => ({ machines: (await ask('/machines')).machines.map(stateOf) })],
  ['GET', /^\/machines\/([^/]+)$/, async ({ id, ask }) => stateOf(await ask(`/machines/${id}`))],
  ['GET', /^\/machines\/([^/]+)\/spc$/, spc],
  ['POST', /^\/machines\/([^/]+)\/commands$/, sendCommand],
  ['GET', /^\/machines\/([^/]+)\/commands\/([^/]+)$/, async ({ id, sub, ask }) => commands.find((c) => c.commandId === sub) ?? ask(`/machines/${id}/commands/${sub}`)],
  ['GET', /^\/machines\/([^/]+)\/test-sessions$/, listTests],
  ['GET', /^\/machines\/([^/]+)\/test-sessions\/([^/]+)$/, getTest]
]

/** Vite 플러그인. target은 실제 BE 주소다 */
export function practiceServer(target) {
  async function answer(req, res, next) {
    const url = new URL(req.url, 'http://localhost')
    const route = url.pathname.startsWith(API) && ROUTES.find(([method, path]) => method === req.method && path.test(url.pathname.slice(API.length)))
    if (!route) return next()

    /** 같은 로그인으로 BE에 묻는다. BE가 거절하면 그 답을 그대로 돌려준다 */
    const ask = async (path, body) => {
      const response = await fetch(`${target}${API}${path}`, {
        method: body ? 'POST' : 'GET',
        headers: { Authorization: req.headers.authorization ?? '', 'Content-Type': 'application/json' },
        body: body && JSON.stringify(body)
      })
      const data = await response.json()
      if (!response.ok) throw new Refusal(response.status, data)
      return data
    }
    const reply = (status, data) => res.writeHead(status, { 'Content-Type': 'application/json' }).end(data && JSON.stringify(data))
    const [method, path, handle] = route
    try {
      const [, id, sub] = url.pathname.slice(API.length).match(path).map(decodeURIComponent)
      const body = method === 'POST' ? JSON.parse(Buffer.concat(await req.toArray())) : null
      reply(method === 'POST' ? 202 : 200, await handle({ id, sub, query: url.searchParams, body, ask }))
    } catch (error) {
      if (error instanceof Refusal) return reply(error.status, error.body)
      console.error(`[연습용 서버] ${req.method} ${url.pathname}: ${error.message}`)
      reply(502) // BE가 꺼져 있다
    }
  }
  const use = (server) => void server.middlewares.use(answer)
  return { name: 'lineye-practice-server', configureServer: use, configurePreviewServer: use }
}
