// 저장된 시세(kit/poe2/digest.mjs 의 buildMarket·emptyTrend 형식)를 화면용으로 바꾸는 순수 함수

import { ALIASES } from './aliases.ts'

export type Market = { items: [id: string, name: string, english?: string][]; pairs: number[] }
export type Trend = { ids: string[]; hours: number[]; prices: (number | null)[][] }
/** 품목 하나를 기준 화폐 하나와 직접 거래한 시장 */
export type Deal = {
  base: string
  /** 1개당 기준 화폐 개수. 게임 교환소에 보이는 비율 */
  price: number
  /** 위 값을 엑잘티드로 바꾼 것. 시장끼리 비교할 때 씀 */
  exalted: number
  /** 최근 1시간에 거래된 품목 개수 */
  amount: number
}
/** deals 는 거래액이 큰 시장부터 */
export type Item = { id: string; name: string; english: string; deals: Deal[] }

export const EXALTED = 'Currency/CurrencyAddModToRare'
export const DIVINE = 'Currency/CurrencyModValues'
export const CHAOS = 'Currency/CurrencyRerollRare'
export const BASES = [EXALTED, DIVINE, CHAOS]

const tradedValue = (i: Item) => i.deals.reduce((sum, d) => sum + d.exalted * d.amount, 0)

/** 엑잘티드·디바인·카오스와 직접 거래된 품목 목록. 거래액이 큰 순서 */
export function itemList({ items, pairs }: Market): Item[] {
  const list: Item[] = items.map(([id, name, english = '']) => ({
    id,
    name,
    english,
    deals: [],
  }))
  // 디바인·카오스를 엑잘티드로 바꾸는 환율. 직접 거래가 없으면 그 시장은 뺌
  const rates: Record<string, number> = { [EXALTED]: 1 }
  const each = (fn: (item: Item, base: Item, amount: number, paid: number) => void) => {
    for (let i = 0; i < pairs.length; i += 4) {
      const [a, b, x, y] = pairs.slice(i, i + 4)
      fn(list[a], list[b], x, y)
      fn(list[b], list[a], y, x)
    }
  }
  each((item, base, amount, paid) => {
    if (base.id === EXALTED && BASES.includes(item.id)) rates[item.id] = paid / amount
  })
  each((item, base, amount, paid) => {
    if (!BASES.includes(base.id) || !rates[base.id]) return
    const price = paid / amount
    item.deals.push({ base: base.id, price, exalted: price * rates[base.id], amount })
  })
  for (const i of list) i.deals.sort((a, b) => b.exalted * b.amount - a.exalted * a.amount)
  return list.filter((i) => i.deals.length).sort((a, b) => tradedValue(b) - tradedValue(a))
}

const squash = (s: string) => s.toLowerCase().replace(/\s/g, '')

/**
 * 한글 이름, 영어 이름, 줄임말로 찾음. 띄어쓰기는 무시하고 "완벽 엑잘"처럼 일부만 나눠 적어도 됨.
 * 줄임말과 똑같으면 맨 앞에 둠
 */
export function search(items: Item[], query: string) {
  const q = squash(query)
  if (!q) return items
  const words = query.toLowerCase().trim().split(/\s+/)
  const exact: Item[] = []
  const rest: Item[] = []
  for (const i of items) {
    const aliases = ALIASES[i.id] ?? []
    const terms = [i.name, i.english, ...aliases].map(squash)
    if (aliases.includes(q)) exact.push(i)
    else if (
      terms.some((t) => t.includes(q)) ||
      words.every((w) => terms.some((t) => t.includes(w)))
    )
      rest.push(i)
  }
  return [...exact, ...rest]
}

export function format(n: number) {
  const digits = n >= 1000 ? 0 : n >= 10 ? 1 : 2
  return n.toLocaleString('ko-KR', { maximumFractionDigits: digits })
}

/** 게임 교환소처럼 한쪽을 1로 맞춘 비율. 1보다 싼 품목은 [여러 개, 1] */
export const ratio = (price: number): [string, string] =>
  price >= 1 ? ['1', format(price)] : [format(1 / price), '1']

export type Point = { hour: number; value: number | null }

/** 마지막 시각에서 거꾸로 hours 시간만큼. 0이면 전체 */
export function trendPoints(trend: Trend, id: string, hours: number): Point[] {
  const row = trend.prices[trend.ids.indexOf(id)] ?? []
  const from = hours ? trend.hours[trend.hours.length - 1] - hours * 3600 : 0
  return trend.hours
    .map((hour, i) => ({ hour, value: row[i] ?? null }))
    .filter((p) => p.hour >= from)
}

/** 마지막 값과 24시간 전 값. 그 시각에 거래가 없으면 before 는 null */
export function change24h(trend: Trend, id: string) {
  const points = trendPoints(trend, id, 24)
  const now = points.findLast((p) => p.value !== null)?.value ?? null
  const before = points[0]?.value ?? null
  return { now, before }
}

/** 지난 시즌 하나. 날마다 가운데 값 (site/poe2/history.json, kit/poe2/history.mjs 가 만듦) */
export type PastSeason = {
  version: string
  league: string
  prices: Record<string, (number | null)[]>
}

/** 이번 시즌을 지난 시즌과 같은 기준(시작부터 24시간씩, 가운데 값)으로 바꿈 */
export function seasonDays(trend: Trend, id: string): (number | null)[] {
  const days: number[][] = []
  for (const { hour, value } of trendPoints(trend, id, 0)) {
    const day = (days[Math.floor((hour - trend.hours[0]) / 86400)] ??= [])
    if (value !== null) day.push(value)
  }
  return Array.from(days, (v = []) => {
    if (!v.length) return null
    const s = v.sort((a, b) => a - b)
    return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2
  })
}

/** 그래프 세로축 눈금. 값 범위를 감싸는 1·2·5 단위 */
export function ticks(min: number, max: number, count = 4): number[] {
  const raw = (max - min || max || 1) / count
  const pow = 10 ** Math.floor(Math.log10(raw))
  const step = pow * [1, 2, 5, 10].find((m) => m * pow >= raw)!
  const start = Math.floor(min / step)
  const end = Math.max(Math.ceil(max / step), start + 1)
  return Array.from({ length: end - start + 1 }, (_, i) => +((start + i) * step).toPrecision(12))
}
