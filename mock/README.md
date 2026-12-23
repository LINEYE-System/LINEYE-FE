# 연습용 서버

BE에 아직 없는 API만 대신 답하는 Vite 플러그인입니다. `npm run dev:mock`으로 켜고, 나머지 요청은 모두 실제 BE로 갑니다.

- **시험 가동 조회(A38, A39)**: 답할 시험이 있어야 하기 때문에, 꺼져 있는 가상 설비를 대신 움직이고 그 설비의 명령(A32, A37)도 받습니다. 명령에는 2초 뒤에 답하고, 시험 가동은 10건을 체결한 뒤 스스로 멈춥니다. 요청 사유에 `실패`라고 쓰면 실패로 끝납니다. 명령을 거절하는 규칙은 BE와 같습니다.
- 가상 설비 프로그램이 켜져 있는 설비의 요청은 그대로 BE로 보냅니다.
- 여기서 바뀐 설비 상태와 시험 결과는 메모리에만 있습니다. 다시 켜면 처음으로 돌아가고, 시험 체결 작업은 체결 이력에 남지 않으며, 이 시험을 근거로 대응 건을 종료하면 BE가 거절합니다. 시드의 시험 가동 #101(M06, 대응 건 #7)은 BE에도 있어서 종료까지 이어집니다.

## BE가 돌려줘야 할 응답

화면은 아래 모양을 기대합니다. API 명세서에 있는 이름은 그대로 썼고, 명세서에 없어서 화면이 정한 것은 **화면이 정함**이라고 적었습니다.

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
- `eligibleForResume`은 이 시험을 근거로 START를 보낼 수 있으면 true입니다. A32가 START를 받을 때 보는 조건과 같으면 됩니다: 대응 건의 마지막 시험이 통과했고, 정지를 확인했고, 마지막 경보보다 뒤에 끝났을 때입니다.

### A38 `GET /machines/{id}/test-sessions/{testSessionId}`

```json
{
  "session": { "id": "4", "alertId": "7", "startedAt": "2026-12-23T15:01:45+09:00", "endedAt": "2026-12-23T15:01:59+09:00" },
  "status": "PASSED",
  "targetCount": 10, "completedCount": 10, "okCount": 10, "spcAbnormalCount": 0, "unevaluatedCount": 0,
  "checks": [{ "name": "목표 체결 수량", "passed": true, "detail": "10/10" }],
  "beforeAfter": {
    "finalTorqueNm": { "before": 1.403, "after": 1.404 },
    "finalAngleDeg": { "before": 110.15, "after": 87.09 },
    "totalTimeSec": { "before": 2.34, "after": 1.79 }
  },
  "eligibleForResume": true
}
```

- `checks`는 BE가 시험을 끝낼 때 저장하는 `test_session.checks`와 같은 모양입니다. 끝나기 전이거나 저장한 것이 없으면 빈 배열로 보냅니다. 그러면 화면이 건수로 알 수 있는 조건 네 개를 만들어 보여 줍니다.
- `beforeAfter`는 조치 전 생산과 시험의 평균입니다. 값이 없는 지표는 빼도 됩니다.

### A02, A03의 `currentStage`

- 상태 보고(A00b)가 생기면 `Finding`, `Thread forming`, `Pre-tightening`, `Tightening` 중 하나를 넣습니다. 체결 중이 아니면 null입니다. 오기 시작하면 설비 상태와 대시보드의 체결 라인에 단계가 나옵니다.
