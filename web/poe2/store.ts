import type { Market, Trend } from './prices'

export type Snapshot = {
  league: string
  /** 시세 기준 시각(그 시간에 거래된 묶음의 시작), unix 초 */
  hour: number
  players: number | null
  playersAt: number
  market: Market
  trend: Trend
}
type Cached = { at: number; data: Snapshot }

const DOCS =
  'https://firestore.googleapis.com/v1/projects/util-cokeys90-dev/databases/(default)/documents/poe2/current'
const KEY = 'poe2:snapshot'
// 수집기가 20분마다 돌므로 그보다 자주 다시 받을 필요가 없음
const FRESH_MS = 10 * 60_000

async function getDoc(path: string) {
  const res = await fetch(DOCS + path)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const { fields } = (await res.json()) as {
    fields: Record<string, { stringValue?: string; integerValue?: string }>
  }
  return {
    text: (k: string) => fields[k]?.stringValue ?? '',
    int: (k: string) => Number(fields[k]?.integerValue ?? 0),
  }
}

function readCache(): Cached | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null')
  } catch {
    return null
  }
}

/** 저장된 시세를 받음. 못 받으면 브라우저에 남은 이전 값을 stale 로 돌려줌 */
export async function load(): Promise<{ data: Snapshot; stale: boolean }> {
  const cached = readCache()
  if (cached && Date.now() - cached.at < FRESH_MS) return { data: cached.data, stale: false }
  try {
    const cur = await getDoc('')
    const season = await getDoc(`/seasons/${encodeURIComponent(cur.text('season'))}`)
    const data: Snapshot = {
      league: cur.text('league'),
      hour: cur.int('hour'),
      players: cur.int('players') || null,
      playersAt: cur.int('playersAt'),
      market: JSON.parse(cur.text('market')),
      trend: JSON.parse(season.text('trend')),
    }
    try {
      localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), data } satisfies Cached))
    } catch {
      // 저장 공간이 없거나 막혀 있으면 매번 새로 받음
    }
    return { data, stale: false }
  } catch (e) {
    if (cached) return { data: cached.data, stale: true }
    throw e
  }
}
