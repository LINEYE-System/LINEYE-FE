# LINEYE-FE

나사 체결 설비의 이상을 생산 담당자와 품질 담당자가 함께 처리하는 화면입니다. (Vue 3, Vite)

## 로컬 실행 방법

### 사전 준비

- Node.js 22.12 이상
- [LINEYE-BE](https://github.com/LINEYE-System/LINEYE-BE) 서버 (BE README의 "로컬 실행 방법"대로 `local` 프로필로 실행)

### 1. 화면 실행

```bash
npm install
npm run dev                   # http://localhost:5173
```

- 개발 서버가 `/api` 요청을 `http://localhost:8080`으로 전달합니다. 백엔드 주소가 다르면 `.env.example`을 `.env`로 복사해 `API_TARGET`을 바꿉니다.

### 2. 테스트와 빌드

```bash
npm test                      # 단위 테스트
npm run build                 # dist/에 배포 파일 생성
npm run preview               # 빌드 결과 확인 (백엔드가 켜져 있어야 합니다)
```

## 화면 공통 규칙

- **요청**: API는 `src/api/http.js`의 `request`로 부릅니다. 토큰 첨부, 401 재발급 후 재시도, 시간 제한, 오류 형식을 여기서 처리합니다.
- **조회**: `usePolling`을 씁니다. 주기는 설계에서 정하지 않아(D11) `POLL`에 모아 두었고, 탭이 가려지면 멈춥니다. 로딩·빈 목록·오류 표시는 `ListState`가 맡습니다.
- **변경**: `useAction`을 씁니다. 보내는 동안 중복 클릭을 막고, 409를 받으면 최신 내용을 다시 불러온 뒤 이유를 보여 줍니다.
- **목록 조건**: `useQueryFilters`로 주소창에 둡니다. 새로고침하거나 뒤로 가도 같은 목록이 나옵니다.
- **표시**: 시간은 항상 한국 시간입니다. 측정값이 없거나 비율의 분모가 0이면 0이 아니라 `–`로 씁니다. 서버 값의 화면 이름은 `src/lib/labels.js`에 있습니다.
- **색**: `src/styles/tokens.css`의 값만 씁니다. 파랑은 내 차례·검토 대기, 초록은 승인, 노랑·주황은 보류·SPC 이상, 빨강은 NOK·반려·실패입니다.

## 구조

```
src/
  api/          요청 공통 처리(http.js)
  router/       주소와 화면 연결
  views/        주소 하나에 화면 하나
  components/   화면에서 쓰는 조각
  composables/  조회(usePolling), 변경(useAction) 등
  lib/          상태 이름표, 시간·숫자 표기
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
