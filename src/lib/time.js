// 화면의 날짜는 브라우저 시간대와 상관없이 항상 한국 시간이다.
const zone = { timeZone: 'Asia/Seoul' }
const formatter = (options) => {
  const format = new Intl.DateTimeFormat('ko-KR', { ...zone, hourCycle: 'h23', ...options })
  return (value) => Object.fromEntries(format.formatToParts(new Date(value)).map((p) => [p.type, p.value]))
}
const full = formatter({ year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short' })

const EMPTY = '–'
const show = (write) => (value) => (value ? write(full(value)) : EMPTY)

export const clock = show((p) => `${p.hour}:${p.minute}:${p.second}`)
export const shortTime = show((p) => `${p.month}.${p.day} ${p.hour}:${p.minute}`)
export const fullTime = show((p) => `${p.year}.${p.month}.${p.day} ${p.hour}:${p.minute}:${p.second}`)
export const dayLabel = show((p) => `${p.month}.${p.day} ${p.weekday}`)
export const hourLabel = show((p) => `${p.hour}시`)

/** 한국 시간 기준 오늘, 'YYYY-MM-DD' */
export const today = (now = Date.now()) => {
  const p = full(now)
  return `${p.year}-${p.month}-${p.day}`
}

export const addDays = (date, days) => {
  const next = new Date(`${date}T00:00:00Z`)
  next.setUTCDate(next.getUTCDate() + days)
  return next.toISOString().slice(0, 10)
}

/** 양 끝을 포함한 일수. 날짜가 비었거나 잘못되면 NaN이라 어떤 비교도 거짓이다 */
export const dayCount = (from, to) => (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1

const midnight = (date) => `${date}T00:00:00+09:00`

/** 화면에서 고른 날짜 두 개(양 끝 포함)를 API의 [from, to) 구간으로 바꾼다 */
export const toPeriod = (fromDate, toDate) => ({
  from: fromDate ? midnight(fromDate) : undefined,
  to: toDate ? midnight(addDays(toDate, 1)) : undefined
})
