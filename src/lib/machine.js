// 설비는 1초마다 서버에 명령을 확인하러 온다. 이보다 오래 소식이 없으면 연결이 끊긴 것으로 본다. 기준은 설계에서 미정이다(D11)
const SILENT_MS = 30_000

export const isConnected = ({ lastSeenAt }, now = Date.now()) => Boolean(lastSeenAt) && now - new Date(lastSeenAt) < SILENT_MS
