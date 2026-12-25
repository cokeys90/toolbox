#!/usr/bin/env node
/*
 * 지난 시즌의 대표 화폐 추이를 site/poe2/history.json 으로 저장. 시즌이 끝났을 때 한 번만 실행
 *   node kit/poe2/history.mjs
 * - 지난 시즌 값은 바뀌지 않으므로 Firestore가 아니라 사이트 파일로 둠 (읽기 한도를 쓰지 않음)
 * - 시즌 시작부터 24시간을 하루로 보고, 6시간 간격 4번의 가운데 값을 씀 (한 시간만 튀는 값을 거름)
 * - 새 시즌이 시작되면 SEASONS 끝에 한 줄 추가하고 다시 실행. 마지막 줄은 진행 중인 시즌이라 받지 않음
 */
import fs from 'node:fs'
import path from 'node:path'
import { ROOT } from '../scripts/lib.mjs'
import { EXALTED, TREND_IDS, median, priceIn, priceInChaos, tradedByLeague } from './digest.mjs'

// start: GGG 데이터에서 그 리그의 거래가 처음 나온 시각(UTC)
const SEASONS = [
  { version: '0.1', league: 'Early Access', start: '2024-12-07T02:00Z' },
  { version: '0.2', league: 'Dawn of the Hunt', start: '2025-04-05T01:00Z' },
  { version: '0.3', league: 'Rise of the Abyssal', start: '2025-08-30T00:00Z' },
  { version: '0.4', league: 'Fate of the Vaal', start: '2025-12-12T22:00Z' },
  { version: '0.5', league: 'Runes of Aldur', start: '2026-05-29T23:00Z' },
  { version: '0.5.5', league: 'Forbidden Rites', start: '2026-09-04T22:00Z' },
  { version: '1.0', league: 'Conquerors of Wraeclast', start: '2026-12-11T22:00Z' },
]
const HOUR = 3600
const DAY = 24 * HOUR
const sec = (iso) => Date.parse(iso) / 1000

async function getDigest(hour) {
  for (let i = 1; ; i++) {
    const res = await fetch(`https://web.poecdn.com/api/currency-exchange/poe2/${hour}`, {
      headers: {
        'User-Agent': 'poe2-price-collector/1.0 (contact: https://github.com/cokeys90/toolbox)',
      },
      signal: AbortSignal.timeout(30_000),
    }).catch((e) => e)
    if (res.ok) return res.json()
    // 4xx가 쌓이면 GGG가 접근을 막으므로 다시 시도하지 않음
    if ((res.status >= 400 && res.status < 500) || i >= 3)
      throw new Error(`${hour}: ${res.status ?? res.message}`)
    await new Promise((r) => setTimeout(r, 2000 * i))
  }
}

const seasons = SEASONS.slice(0, -1).map((s, i) => ({
  ...s,
  days: Math.floor((sec(SEASONS[i + 1].start) - sec(s.start)) / DAY),
}))
const jobs = seasons.flatMap((s) =>
  Array.from({ length: s.days * 4 }, (_, i) => ({
    s,
    day: Math.floor(i / 4),
    hour: sec(s.start) + (i * 6 + 3) * HOUR,
  })),
)
const samples = new Map() // '기준|리그|화폐|날' → 값들
const BASES = { prices: (pairs, id) => priceIn(pairs, id, EXALTED), chaos: priceInChaos }
let next = 0
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (next < jobs.length) {
      const { s, day, hour } = jobs[next++]
      const pairs = tradedByLeague(await getDigest(hour)).get(s.league) ?? []
      for (const [base, priceOf] of Object.entries(BASES))
        for (const id of TREND_IDS) {
          const price = priceOf(pairs, id)
          const key = `${base}|${s.league}|${id}|${day}`
          if (price !== null) samples.set(key, [...(samples.get(key) ?? []), price])
        }
    }
  }),
)

const daily = (base, { league, days }) =>
  Object.fromEntries(
    TREND_IDS.map((id) => [
      id,
      Array.from({ length: days }, (_, d) =>
        median(samples.get(`${base}|${league}|${id}|${d}`) ?? []),
      ),
    ]),
  )
const out = seasons.map((s) => ({
  version: s.version,
  league: s.league,
  prices: daily('prices', s),
  chaos: daily('chaos', s),
}))
fs.writeFileSync(path.join(ROOT, 'site/poe2/history.json'), JSON.stringify(out) + '\n')
console.log(`✓ ${jobs.length}번 받아 시즌 ${out.length}개 저장`)
