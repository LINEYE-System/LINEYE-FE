# LINEYE-FE

나사 체결 설비의 이상을 생산 담당자와 품질 담당자가 함께 처리하는 화면입니다. (Vue 3, Vite)

## 로컬 실행 방법

### 사전 준비

- Node.js 22.12 이상
- [LINEYE-BE](https://github.com/LINEYE-System/LINEYE-BE) 서버 (BE README의 "로컬 실행 방법"대로 `local` 프로필로 실행)

### 1. 화면 실행

```bash
npm ci                        # 처음 한 번, package-lock.json이 바뀌었을 때
npm run dev                   # http://localhost:5173
```

- 로그인은 BE README의 테스트 계정(`prod01`, `prod02`, `quality01`)으로 합니다.
- 개발 서버가 `/api` 요청을 `http://localhost:8080`으로 전달합니다. 백엔드 주소가 다르면 `.env.example`을 `.env`로 복사해 `API_TARGET`을 바꿉니다.
- 설비 제어까지 확인하려면 [LINEYE-equipment](https://github.com/LINEYE-System/LINEYE-equipment)의 가상 설비도 켭니다. 꺼져 있으면 설비가 "연결 끊김"으로 보이고, 보낸 명령은 설비가 다시 연결될 때까지 기다립니다.
- 로그인 쿠키는 탭끼리 같이 쓰기 때문에 한 브라우저에서는 한 계정만 쓸 수 있습니다. 생산·품질 담당자를 같이 확인하려면 시크릿 창을 하나 더 엽니다.

### 2. 테스트와 빌드

```bash
npm test                      # 단위 테스트
npm run build                 # dist/에 배포 파일 생성
npm run preview               # 빌드 결과 확인 (백엔드가 켜져 있어야 합니다)
```

## 화면

| 화면                        | 주소                               | 하는 일                                                    | API                         |
|-----------------------------|------------------------------------|------------------------------------------------------------|-----------------------------|
| S06 로그인·회원가입         | `/login`, `/signup`                | 로그인하면 보던 화면으로 돌아감                            | A26, A27, A28, A43          |
| S06 내 정보                 | `/me`                              | 이름·비밀번호 변경, 탈퇴                                   | A29, A30, A31               |
| S01 대시보드                | `/dashboard`                       | 오늘·최근 7일 집계, 체결 라인, 진행 중인 대응, 보류 제품   | A02, A06~A08, A12, A17, A25 |
| S02 설비 상태               | `/machines/:id`                    | 보고된 상태, 최근 체결, 진행 중인 대응, 오늘 생산          | A02, A03, A05, A07, A25     |
| S07 설비 제어               | `/machines/:id/control`            | 가동 시작·중단 요청과 결과(품질 담당자)                    | A02, A03, A32, A37          |
| S03 체결 이력               | `/runs`                            | 기간·설비·위치·판정·SPC·제품·작업 ID로 조회                | A05                         |
| S03-D 체결 상세             | `/runs/:id`                        | 단계별 측정값, SPC 평가, 경보                              | A06                         |
| S04-1 이상 대응             | `/alerts`                          | 진행 중인 건(내 차례 먼저), 전체 목록                      | A07                         |
| S04-1-D 이상 대응 상세      | `/alerts/:id`                      | 접수, 영향 제품 연결·보류, 설비 중단, 생산 지속 판단, 종료 | A03, A08~A11, A32, A40\~A42 |
| S04-3 조치 기록             | `/responses`                       | 상태·설비·기간·제목으로 조회                               | A17                         |
| S04-3-D 조치 기록 작성·상세 | `/responses/new`, `/responses/:id` | 초안 저장, 제출, 반려 후 재제출, 초안 삭제                 | A18~A21, A35                |
| S04-4 조치 보고 검토        | `/reviews/:id`                     | 승인·반려(사유 필수)                                       | A36                         |
| S04-2 제품 품질             | `/products`                        | 상태·설비·기간·제품 ID로 조회                              | A12                         |
| S04-2-D 제품 상세           | `/products/:id`                    | 보류, 외부 검사 기록, 사용 승인·폐기                       | A13~A16                     |
| S05-1 AI 분석               | `/analysis`                        | 질문(생산 담당자), 결과와 근거 숫자, 지난 분석             | A22~A24                     |
| S05-2 품질 통계             | `/statistics`                      | NOK율·SPC 이상률·폐기율·경보, 일별·시간별 추이             | A25                         |

S02-SPC 관리도와 S08 시험 가동 화면은 아직 없습니다. BE에 API가 생기면 아래 "화면 추가 방법"을 참고해 추가합니다.

## 화면 공통 규칙

- **버튼**: 대응 건의 버튼은 서버가 준 `allowedActions`로 보여 줍니다. 제품과 설비 명령은 서버와 같은 규칙(`src/lib/product.js`, `src/lib/machine.js`)으로 막고 이유를 적습니다. 최종 검사는 서버가 합니다.
- **설비 명령**: 202는 접수일 뿐이고 설비가 응답해야 상태가 바뀝니다. 명령을 보낸 탭이 결과(A37)를 물어 적용됐는지, 거절했으면 이유가 무엇인지 알려 줍니다. 결과가 나올 때까지 그 설비에는 다른 명령을 보낼 수 없습니다.
- **설비 연결**: 30초 넘게 통신이 없으면 연결이 끊긴 것으로 보고 "마지막 상태"라고 씁니다. 기준은 설계에서 정하지 않아(D11) `src/lib/machine.js`에 두었습니다.
- **토큰**: 액세스 토큰은 메모리에만 둡니다(localStorage 사용 금지). 401을 받으면 `/auth/refresh`로 재발급한 뒤 원래 요청을 다시 보냅니다. 재발급은 요청이나 탭이 여러 개여도 한 번에 하나만 보냅니다.
- **조회**: `usePolling`을 씁니다. 목록과 집계는 15초, 설비 상태와 이상 대응 상세는 5초마다 다시 부르고 탭이 가려지면 멈춥니다. 주기는 설계에서 정하지 않아(D11) `POLL`에 모아 두었습니다.
- **변경**: `useAction`을 씁니다. 보내는 동안 중복 클릭을 막고, 409를 받으면 최신 내용을 다시 불러온 뒤 이유를 보여 줍니다.
- **목록 조건**: `useQueryFilters`로 주소창에 둡니다. 새로고침하거나 뒤로 가도 같은 목록이 나옵니다. 고를 수 있는 설비는 설비 목록(A02)에서 받습니다.
- **체결 라인**: 대시보드의 라인은 화면 폭이 800px 이상일 때만 three.js를 내려받아 3D로 그립니다. 좁거나 WebGL을 쓸 수 없으면 같은 내용을 글자판으로 보여 줍니다. 무엇을 표시할지는 `src/lib/station.js`가 정하고, 서버가 주지 않은 상태는 만들지 않습니다.
- **표시**: 시간은 항상 한국 시간입니다. 측정값이 없거나 비율의 분모가 0이면 0이 아니라 `–`로 씁니다. 서버 값의 화면 이름은 `src/lib/labels.js`에 있습니다.
- **색**: `src/styles/tokens.css`의 값만 씁니다. 파랑은 내 차례·검토 대기, 초록은 승인, 노랑·주황은 보류·SPC 이상, 빨강은 NOK·반려·실패입니다.

## 화면 추가 방법

1. `src/api/index.js`에 API 함수를 추가합니다.
2. `src/views/`에 화면을 만들고 `src/router/index.js`의 `children`에 넣습니다.
3. `src/components/AppShell.vue`의 `groups`에 메뉴를 넣습니다.

BE에 API가 생기면 아래도 같이 바꿉니다.

| 생기는 것                     | 바꿀 곳                                                                      |
|-------------------------------|------------------------------------------------------------------------------|
| A01 대시보드                  | `src/views/DashboardView.vue` (지금은 A02, A07, A12, A17, A25를 따로 호출)   |
| 설비의 현재 체결 단계         | `src/lib/station.js`의 `step` (지금은 몇 단계인지 그리지 않음)               |
| A04 SPC 관리도, A38 시험 가동 | `src/components/MachineHeader.vue`의 `TABS`에 탭 추가                        |
| A32 시험 가동·재가동          | `src/lib/labels.js`의 `COMMAND`, `src/lib/machine.js`의 규칙                 |
| A39 시험 가동 목록            | `src/lib/incident.js`의 `hasContinueDecision`에 시험 통과를 종료 근거로 추가 |

## 구조

```
src/
  api/          요청 공통 처리(http.js), API 목록(index.js)
  router/       주소와 화면 연결, 로그인 확인
  views/        주소 하나에 화면 하나
  components/   화면에서 쓰는 조각
  composables/  조회(usePolling), 변경(useAction), 로그인 상태(useSession) 등
  lib/          상태 이름표, 시간·숫자 표기, 업무 규칙
  scene/        대시보드의 3D 체결 라인(three.js)
  styles/       색·간격 값(tokens.css), 공통 모양(base.css)
```

디자인은 [Astryx](https://github.com/meta/astryx) neutral 테마의 색·간격·모서리 값을 옮겨 씁니다. Astryx 컴포넌트는 React 전용이라 쓰지 않습니다.

## 배포

- `npm run build`로 만든 `dist/`를 웹 서버에 올립니다.
- 화면과 API는 **같은 주소**에서 열려야 합니다. BE에 CORS 설정이 없고 리프레시 쿠키가 `SameSite=Strict`이기 때문입니다.

```nginx
location /api/ { proxy_pass http://127.0.0.1:8080; }        # AI 분석은 30초까지 걸리므로 제한 시간을 그보다 길게
location /     { root /srv/lineye-fe; try_files $uri /index.html; }
```
