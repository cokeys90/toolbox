import test from 'node:test'
import assert from 'node:assert/strict'
import * as D from './digest.mjs'

const EX = 'Metadata/Items/Currency/CurrencyAddModToRare'
const DV = 'Metadata/Items/Currency/CurrencyModValues'
const market = (league, a, b, x, y) => ({
  league,
  market_pair: [a, b],
  volume_traded: { [a]: x, [b]: y },
  // 실제 API처럼 lowest 쪽 값이 더 클 수도 있음
  lowest_ratio: { [a]: 1, [b]: 330 },
  highest_ratio: { [a]: 2, [b]: 560 },
})
const league = (n) => Array.from({ length: n }, () => ['a', 'b', 1, 1])

test('거래가 없는 시장은 빼고 리그별로 모음', () => {
  const by = D.tradedByLeague({
    markets: [market('S1', DV, EX, 2, 600), market('S1', DV, EX, 0, 0)],
  })
  assert.deepEqual(by.get('S1'), [['Currency/CurrencyModValues', D.EXALTED, 2, 600, 280, 330]])
})

test('가격은 시장의 앞뒤 순서와 관계없이 1개당 엑잘티드', () => {
  const id = 'Currency/CurrencyModValues'
  assert.equal(D.priceIn([[id, D.EXALTED, 2, 600]], id, D.EXALTED), 300)
  assert.equal(D.priceIn([[D.EXALTED, id, 600, 2]], id, D.EXALTED), 300)
  assert.equal(D.priceIn([], id, D.EXALTED), null)
})

test('새 시즌은 이전 시즌보다 거래가 적어도 바로 바뀜', () => {
  const by = new Map([
    ['Old', league(560)],
    ['New', league(287)],
    ['HC New', league(300)],
  ])
  assert.equal(D.pickLeague(by, 'Old', ['Old']), 'New')
  // 바뀐 뒤에는 이전 시즌으로 되돌아가지 않음
  assert.equal(D.pickLeague(by, 'New', ['Old', 'New']), 'New')
})

test('상시·하드코어·개인 리그와 막 열린 리그는 시즌으로 안 봄', () => {
  const by = new Map([
    ['Early Access', league(500)],
    ['Standard', league(500)],
    ['HC New', league(500)],
    ['Friends (PL87432)', league(500)],
    ['New', league(20)],
  ])
  assert.equal(D.pickLeague(by, 'Old', ['Old']), 'Old')
})

test('이름이 같아도 초기화 시각으로 시즌을 나눔', () => {
  const splits = { 'Runes of Aldur': [1000] }
  assert.equal(D.seasonId('Runes of Aldur', 999, splits), 'runes-of-aldur')
  assert.equal(D.seasonId('Runes of Aldur', 1000, splits), 'runes-of-aldur-2')
})

test('같은 시간을 다시 넣어도 추이가 늘지 않음', () => {
  const t = D.emptyTrend()
  D.appendTrend(t, 3600, [['Currency/CurrencyModValues', D.EXALTED, 1, 300]])
  D.appendTrend(t, 3600, [['Currency/CurrencyModValues', D.EXALTED, 1, 999]])
  assert.deepEqual([t.hours, t.prices[0], t.prices[1]], [[3600], [300], [null]])
})

test('최신 시세는 품목 번호로 줄이고 이름이 없으면 id 끝부분을 씀', () => {
  const m = D.buildMarket(
    [
      ['x/A', 'x/B', 1, 2],
      ['x/B', 'x/C', 3, 4],
    ],
    { 'x/A': ['가', 'A orb'] },
  )
  assert.deepEqual(m.items, [
    ['x/A', '가', 'A orb'],
    ['x/B', 'B', 'B'],
    ['x/C', 'C', 'C'],
  ])
  assert.deepEqual(m.pairs, [0, 1, 1, 2, 1, 2, 3, 4])
})

test('24시간 전 거래를 같은 순서로 붙이고 없던 시장은 0', () => {
  const pairs = [
    ['x/A', 'x/B', 1, 2],
    ['x/B', 'x/C', 3, 4],
  ]
  assert.deepEqual(D.buildMarket(pairs, {}, [['x/B', 'x/C', 7, 8]]).before, [0, 0, 7, 8])
  assert.equal('before' in D.buildMarket(pairs, {}), false)
})

test('카오스 기준 추이는 실제 카오스 시장 값이고 카오스 자리에는 엑잘티드 값', () => {
  const t = D.emptyTrend()
  const divine = 'Currency/CurrencyModValues'
  D.appendTrend(t, 3600, [
    [divine, D.EXALTED, 1, 300],
    [divine, D.CHAOS, 1, 24],
    [D.EXALTED, D.CHAOS, 100, 8],
  ])
  assert.deepEqual(
    [t.prices[0], t.chaos[0], t.prices[1], t.chaos[1]],
    [[300], [24], [12.5], [0.08]],
  )
  // 카오스 값을 쌓기 전에 만든 추이도 그대로 이어감
  const old = { ids: [divine], hours: [], prices: [[]] }
  D.appendTrend(old, 3600, [[divine, D.EXALTED, 1, 300]])
  assert.deepEqual(old, { ids: [divine], hours: [3600], prices: [[300]] })
})
