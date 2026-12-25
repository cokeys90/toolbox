// GGG 화폐 교환소 1시간 묶음(digest)을 화면용으로 줄이는 순수 함수. 네트워크·저장은 collect.mjs

const P = 'Metadata/Items/'
export const EXALTED = 'Currency/CurrencyAddModToRare'
export const CHAOS = 'Currency/CurrencyRerollRare'

/** 추이를 저장하는 대표 화폐. 값은 엑잘티드 오브 기준과 카오스 오브 기준 두 가지 */
export const TREND_IDS = [
  'Currency/CurrencyModValues', // 신성한 오브(디바인)
  'Currency/CurrencyRerollRare', // 카오스 오브
  'Currency/CurrencyRemoveMod', // 소멸의 오브
  'Currency/CurrencyCorrupt', // 바알 오브
  'Currency/CurrencyUpgradeRandomly', // 기회의 오브
  'Currency/CurrencyAddModToRare2', // 상위 엑잘티드 오브
  'Currency/CurrencyAddModToRare3', // 완벽한 엑잘티드 오브
  'Currency/CurrencyRerollRare3', // 완벽한 카오스 오브
  'Currency/CurrencyAddModToMagic3', // 완벽한 확장의 오브
  'Currency/CurrencyAddSkillGemSocket5', // 완벽한 쥬얼러 오브
]

/** 리그 이름은 그대로인데 경제만 초기화되면 { '리그 이름': [초기화 시각(unix 초)] } 을 넣어 시즌을 나눔 */
export const SEASON_SPLITS = {}

// 상시 리그, 하드코어, 1인 전용, 개인 리그(이름 끝 "(PL1234)")는 시즌으로 보지 않음
const notSeason = /^(Standard|Early Access|Hardcore)$|^(HC|SSF|Hardcore) |\(PL\d+\)$/
// 새 시즌 첫 시간대는 이전 시즌보다 거래가 적음. 그래서 순위가 아니라 최소 시장 수로 판단
const MIN_MARKETS = 100

export const shortId = (id) => (id.startsWith(P) ? id.slice(P.length) : id)

/**
 * 리그별로 거래가 있었던 시장만 모음 → Map(리그, [[a, b, a 거래량, b 거래량, 최저, 최고], ...])
 * 최저·최고는 a 1개당 b 개수. API 문서에 뜻이 없지만 평균이 늘 그 사이라 그 시간의 거래 범위로 봄 (2026-12 확인)
 */
export function tradedByLeague(digest) {
  const out = new Map()
  for (const m of digest.markets) {
    const [a, b] = m.market_pair
    const x = m.volume_traded[a]
    const y = m.volume_traded[b]
    if (!x || !y) continue
    if (!out.has(m.league)) out.set(m.league, [])
    const range = [m.lowest_ratio, m.highest_ratio].map((r) => round(r[b] / r[a]))
    out.get(m.league).push([shortId(a), shortId(b), x, y, ...range.sort((p, q) => p - q)])
  }
  return out
}

/** 이 시간대의 시즌 리그. 처음 보는 정식 리그가 열렸으면 그쪽으로 바꾸고, 아니면 current 유지 */
export function pickLeague(byLeague, current, seen) {
  const fresh = [...byLeague]
    .filter(([name, p]) => !notSeason.test(name) && !seen.includes(name) && p.length >= MIN_MARKETS)
    .sort((a, b) => b[1].length - a[1].length)[0]
  return fresh ? fresh[0] : current
}

export function seasonId(league, hour, splits = SEASON_SPLITS) {
  const n = (splits[league] || []).filter((t) => hour >= t).length
  const slug = league
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')
  return n ? `${slug}-${n + 1}` : slug
}

/** 1개 값(base 기준). 그 시간에 직접 거래가 없으면 null */
export function priceIn(pairs, id, base) {
  for (const [a, b, x, y] of pairs) {
    if (a === id && b === base) return round(y / x)
    if (b === id && a === base) return round(x / y)
  }
  return null
}
/** 카오스 기준 값. 카오스 자신은 늘 1이라 그 자리에 엑잘티드 오브의 값을 둠 */
export const priceInChaos = (pairs, id) => priceIn(pairs, id === CHAOS ? EXALTED : id, CHAOS)
const round = (n) => Number(n.toPrecision(5))

/** 가운데 값. 비어 있으면 null */
export function median(values) {
  if (!values.length) return null
  const s = [...values].sort((a, b) => a - b)
  const mid = s.length >> 1
  return round(s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2)
}

export const emptyTrend = () => ({
  ids: TREND_IDS,
  hours: [],
  prices: TREND_IDS.map(() => []),
  chaos: TREND_IDS.map(() => []),
})

/** 추이에 한 시간을 덧붙임. 이미 들어간 시간이면 그대로 둠(재실행해도 안전) */
export function appendTrend(trend, hour, pairs) {
  if (trend.hours.length && hour <= trend.hours.at(-1)) return
  trend.hours.push(hour)
  // 대표 화폐를 나중에 바꿔도 앞부분 길이가 맞게 저장된 ids 순서를 씀
  trend.ids.forEach((id, i) => {
    trend.prices[i].push(priceIn(pairs, id, EXALTED))
    // 카오스 값을 쌓기 전에 시작한 추이에는 없음. --from 으로 다시 채우면 생김
    trend.chaos?.[i].push(priceInChaos(pairs, id))
  })
}

/**
 * 최신 시세 전체. items 는 [id, 한글, 영어]. 쌍은 품목 번호로 줄여 평평한 배열 [a, b, a 거래량, b 거래량, ...]. ranges 는 같은 순서의 [최저, 최고, ...].
 * before 는 같은 순서의 24시간 전 [a 거래량, b 거래량, ...], 그때 거래가 없으면 0. 24시간 전 자료가 없으면 빠짐
 */
export function buildMarket(pairs, names, oldPairs) {
  const index = new Map()
  const at = (id) => index.get(id) ?? (index.set(id, index.size), index.size - 1)
  const flat = pairs.flatMap(([a, b, x, y]) => [at(a), at(b), x, y])
  const items = [...index.keys()].map((id) => {
    const [ko = id.split('/').pop(), en = ko] = names[id] ?? []
    return [id, ko, en]
  })
  const market = { items, pairs: flat, ranges: pairs.flatMap((p) => p.slice(4)) }
  if (oldPairs) {
    const old = new Map(oldPairs.map(([a, b, x, y]) => [`${a} ${b}`, [x, y]]))
    market.before = pairs.flatMap(([a, b]) => old.get(`${a} ${b}`) ?? [0, 0])
  }
  return market
}
