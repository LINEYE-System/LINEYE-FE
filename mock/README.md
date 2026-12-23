# 연습용 서버

BE에 아직 없는 API만 대신 답하는 Vite 플러그인입니다. `npm run dev:mock`으로 켜고, 나머지 요청은 모두 실제 BE로 갑니다.

- **SPC 관리도(A04)**: BE의 체결 이력(A05)과 실제 기준값(BE `V4__spc_baseline.sql`)으로 계산합니다. 점을 누르면 실제 체결 작업이 열립니다.
- **설비 명령(A32, A37)과 시험 가동(A38, A39)**: 꺼져 있는 가상 설비를 대신 움직입니다. 명령에는 2초 뒤에 답하고, 시험 가동은 10건을 체결한 뒤 스스로 멈춥니다. 요청 사유에 `실패`라고 쓰면 실패로 끝납니다.
- 가상 설비 프로그램이 켜져 있는 설비의 명령은 그대로 BE로 보냅니다.
- 여기서 바뀐 설비 상태와 시험 결과는 메모리에만 있습니다. 다시 켜면 처음으로 돌아가고, 시험 체결 작업은 체결 이력에 남지 않으며, 이 시험을 근거로 대응 건을 종료하면 BE가 거절합니다. 시드의 시험 가동 #101(M06, 대응 건 #7)은 BE에도 있어서 종료까지 이어집니다.

## BE가 돌려줘야 할 응답

화면은 아래 모양을 기대합니다. API 명세서에 있는 이름은 그대로 썼고, 명세서에 없어서 화면이 정한 것은 **화면이 정함**이라고 적었습니다.

### A04 `GET /machines/{id}/spc?position=L&metric=FINAL_TORQUE&mode=PRODUCTION&limit=100&from&to`

```json
{
  "baseline": { "version": 2, "cl": 1.4046, "ucl": 1.41578, "lcl": 1.39342, "mrUcl": 0.013731, "mrLcl": 0 },
  "points": [{ "runId": "5f0c2a7e-…", "value": 1.45, "mr": 0.05, "iSignal": true, "mrSignal": false }],
  "evaluatedCount": 98
}
```

- `points`는 작업 순서(오래된 것이 앞)입니다. 측정값이 없으면 `value`가 null, 직전 값이 없으면 `mr`과 `mrSignal`이 null입니다.
- 신호는 명세대로 true/false를 보내도 되고, 체결 상세(A06)처럼 `"ABNORMAL"`을 보내도 읽습니다.
- 기준값이 없으면 `baseline`을 null로 보냅니다. 관리한계 없이 측정값만 표로 보여 줍니다.
- `limit`은 50, 100, 200을 보냅니다.

### A32 `POST /machines/{id}/commands`

```json
{ "command": "TEST", "reason": "조치 확인", "version": 4, "alertId": "7" }
{ "command": "RESUME", "reason": "시험 통과 확인", "version": 6, "alertId": "7", "testSessionId": "4" }
{ "command": "STOP", "reason": "반복 이상 점검", "version": 3, "alertId": "7" }
```

- 응답은 지금처럼 `{ "commandId", "status" }`이고, TEST에는 `testSessionId`가 더 필요합니다.
- 이상 대응 상세에서 보낸 STOP에만 `alertId`가 붙습니다. 이때 설비가 `FAULT_STOPPED`로 멈춰야 시험 가동으로 이어집니다. 제어 화면에서 보낸 STOP은 `STOPPED`로 멈추는 일반 정지입니다. (**화면이 정함**)

### A39 `GET /machines/{id}/test-sessions?alertId&page&size`

```json
{
  "items": [
    {
      "id": "4", "alertId": "7", "status": "PASSED",
      "targetCount": 10, "completedCount": 10, "okCount": 10, "spcAbnormalCount": 0, "unevaluatedCount": 0,
      "startedAt": "2026-12-23T15:01:45+09:00", "endedAt": "2026-12-23T15:01:59+09:00",
      "eligibleForResume": true
    }
  ],
  "page": 0, "size": 20, "total": 1
}
```

- 목록 한 줄의 모양은 **화면이 정함**. 최신순입니다.
- `status`는 DB와 같은 `PENDING`, `RUNNING`, `PASSED`, `FAILED`, `CANCELLED`입니다.
- `eligibleForResume`은 이 시험을 근거로 RESUME을 보낼 수 있으면 true입니다. 마지막 경보 뒤에 통과했고, 그 뒤에 실패한 시험이 없을 때를 생각했습니다. (**화면이 정함**)

### A38 `GET /machines/{id}/test-sessions/{testSessionId}`

```json
{
  "session": { "id": "4", "alertId": "7", "startedAt": "2026-12-23T15:01:45+09:00", "endedAt": null },
  "status": "RUNNING",
  "targetCount": 10, "completedCount": 3, "okCount": 3, "spcAbnormalCount": 0, "unevaluatedCount": 0,
  "checks": [{ "name": "설비 정지 확인", "passed": null, "detail": "시험 뒤 확인" }],
  "beforeAfter": {
    "finalTorqueNm": { "before": 1.403, "after": 1.404 },
    "finalAngleDeg": { "before": 110.15, "after": 87.09 },
    "totalTimeSec": { "before": 2.34, "after": 1.79 }
  },
  "eligibleForResume": false
}
```

- `checks`의 `passed`는 true, false, 아직 모르면 null입니다. 빈 배열로 보내면 화면이 건수로 알 수 있는 조건 네 개를 만들어 보여 줍니다. (**화면이 정함**)
- `beforeAfter`는 조치 전 생산과 시험의 평균입니다. 값이 없는 지표는 빼도 됩니다.

### A02, A03의 `currentStage`

- 상태 보고(A00b)가 생기면 `Finding`, `Thread forming`, `Pre-tightening`, `Tightening` 중 하나를 넣습니다. 체결 중이 아니면 null입니다. 오기 시작하면 설비 상태와 대시보드의 체결 라인에 단계가 나옵니다.
