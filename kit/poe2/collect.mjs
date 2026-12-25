#!/usr/bin/env node
/*
 * PoE2 화폐 시세·스팀 접속자 수집기 (.github/workflows/poe2-collect.yml 이 20분마다 실행)
 *   node kit/poe2/collect.mjs [--from 2026-12-12T00:00Z] [--dry 폴더]
 * - 저장된 next 시각부터 GGG 1시간 묶음을 차례로 받아 밀린 시간까지 채움
 * - 저장: Firestore poe2/current (최신 시세, 접속자), poe2/current/seasons/<시즌> (추이). 한 번에 커밋해 반쯤 저장되는 일이 없음
 * - --dry: Firestore 대신 폴더의 JSON 파일을 읽고 씀 (키 없이 시험용)
 * - 처음 한 번은 --from 이 필요. 저장된 값이 있을 때 --from 을 주면 이번 시즌 추이를 그 시각부터 새로 만듦(추이에 넣는 값을 바꿨을 때)
 */
import fs from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { openFirestore } from './firestore.mjs'
import * as D from './digest.mjs'

const CX = 'https://web.poecdn.com/api/currency-exchange/poe2/'
const STEAM =
  'https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=2694490'
const NAMES = ['Korean/', ''].map(
  (lang) => `https://repoe-fork.github.io/poe2/${lang}base_items.min.json`,
)
const HOUR = 3600
// 오래 멈췄다 다시 돌 때 실행 시간 제한에 걸리지 않게 나눠 받음. 나머지는 다음 실행이 이어서 받음
const MAX_HOURS = 500
const AHEAD = 4

const { values: args } = parseArgs({
  options: { from: { type: 'string' }, dry: { type: 'string' } },
})

async function getJSON(url, { allow404 = false } = {}) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'poe2-price-collector/1.0 (contact: https://github.com/cokeys90/toolbox)',
        },
        signal: AbortSignal.timeout(30_000),
      })
      if (allow404 && res.status === 404) return null
      // 4xx가 쌓이면 GGG가 접근을 막으므로 다시 시도하지 않음
      if (res.status >= 400 && res.status < 500)
        throw Object.assign(new Error(`HTTP ${res.status} ${url}`), { fatal: true })
      if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`)
      return await res.json()
    } catch (e) {
      if (e.fatal || i >= 3) throw e
      await new Promise((r) => setTimeout(r, 2000 * i))
    }
  }
}

function openFiles(dir) {
  const file = (p) => path.join(dir, p.replaceAll('/', '__') + '.json')
  return {
    get: async (p) =>
      fs.existsSync(file(p)) ? JSON.parse(fs.readFileSync(file(p), 'utf8')) : null,
    commit: async (docs) => {
      fs.mkdirSync(dir, { recursive: true })
      for (const [p, data] of Object.entries(docs))
        fs.writeFileSync(file(p), JSON.stringify({ ...(await db.get(p)), ...data }))
    },
  }
}

const db = args.dry ? openFiles(args.dry) : await openFirestore()
const CURRENT = 'poe2/current'
const seasonPath = (id) => `${CURRENT}/seasons/${id}`

const saved = await db.get(CURRENT)
const state =
  saved && !args.from ? JSON.parse(saved.state) : { league: null, seen: [], next: startFrom() }
const market = saved?.market ? JSON.parse(saved.market) : null

function startFrom() {
  const t = Date.parse(args.from ?? '')
  if (Number.isNaN(t))
    throw new Error('저장된 값이 없음. 처음에는 --from 2026-12-12T00:00Z 처럼 시작 시각이 필요')
  return Math.floor(t / 1000 / HOUR) * HOUR
}

// 1. 밀린 시간 받기
const seasons = {} // 이번 실행에서 바뀐 시즌 문서
let latest = null
let count = 0
// 오래된 시간은 응답이 1~2초씩 걸려 몇 개를 미리 요청해 둠
const pending = new Map()
function digestAt(hour) {
  for (let h = hour; h < hour + AHEAD * HOUR; h += HOUR) {
    // 아직 끝나지 않은 시간은 받을 수 없음
    if (pending.has(h) || h + HOUR > Date.now() / 1000) continue
    const p = getJSON(CX + h, { allow404: true })
    p.catch(() => {}) // 실패는 그 시간을 await 할 때 처리
    pending.set(h, p)
  }
  const p = pending.get(hour)
  pending.delete(hour)
  return p
}
while (count < MAX_HOURS) {
  const hour = state.next
  const digest = await digestAt(hour)
  if (!digest || digest.next_change_id <= hour) break

  const byLeague = D.tradedByLeague(digest)
  state.league = D.pickLeague(byLeague, state.league, state.seen)
  if (state.league && !state.seen.includes(state.league)) state.seen.push(state.league)
  const pairs = byLeague.get(state.league)
  if (pairs) {
    const id = D.seasonId(state.league, hour)
    if (!seasons[id]) {
      const doc = args.from ? null : await db.get(seasonPath(id))
      seasons[id] = { league: state.league, trend: doc ? JSON.parse(doc.trend) : D.emptyTrend() }
    }
    D.appendTrend(seasons[id].trend, hour, pairs)
    latest = { hour, season: id, pairs }
  }
  state.next = digest.next_change_id
  count++
}

// 24시간 전 같은 시즌의 거래. 등락을 보여 주는 용도라 못 받아도 시세 저장은 막지 않음
async function dayBefore({ hour, season }) {
  const old = hour - 24 * HOUR
  if (D.seasonId(state.league, old) !== season) return undefined
  try {
    const digest = await getJSON(CX + old, { allow404: true })
    return digest ? D.tradedByLeague(digest).get(state.league) : undefined
  } catch (e) {
    console.warn(`⚠ 24시간 전 시세를 못 받음: ${e.message}`)
  }
}

// 2. 문서 만들기
const docs = {}
for (const [id, s] of Object.entries(seasons))
  // shortcut: 시즌 추이를 문서 하나에 시간별로 저장(한 시즌 약 400KB), 문서가 700KB를 넘으면 오래된 구간을 하루 단위로 줄이기
  docs[seasonPath(id)] = {
    league: s.league,
    start: s.trend.hours[0],
    trend: JSON.stringify(s.trend),
  }

const current = { state: JSON.stringify(state) }
if (latest) {
  // id → [한글, 영어]
  let names = Object.fromEntries((market?.items ?? []).map(([id, ...both]) => [id, both]))
  if (latest.pairs.some(([a, b]) => !names[a]?.[1] || !names[b]?.[1])) {
    try {
      const [ko, en] = await Promise.all(NAMES.map((url) => getJSON(url)))
      names = Object.fromEntries(
        Object.entries(en).map(([id, v]) => [D.shortId(id), [ko[id]?.name ?? v.name, v.name]]),
      )
    } catch (e) {
      console.warn(`⚠ 품목 이름을 못 받아 저장된 이름만 씀: ${e.message}`)
    }
  }
  current.league = state.league
  current.season = latest.season
  current.hour = latest.hour
  current.market = JSON.stringify(D.buildMarket(latest.pairs, names, await dayBefore(latest)))
}

// 접속자 수는 실패해도 시세 저장을 막지 않음
try {
  const { response } = await getJSON(STEAM)
  if (!Number.isInteger(response?.player_count)) throw new Error('응답에 player_count 없음')
  current.players = response.player_count
  current.playersAt = Math.floor(Date.now() / 1000)
} catch (e) {
  console.warn(`⚠ 스팀 접속자 수를 못 받음: ${e.message}`)
}
docs[CURRENT] = current

await db.commit(docs)
console.log(
  `✓ ${count}시간치 받음, 시즌 ${state.league ?? '없음'}, 다음 ${new Date(state.next * 1000).toISOString()}, 접속자 ${current.players ?? '-'}`,
)
