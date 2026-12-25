import test from 'node:test'
import assert from 'node:assert/strict'
import * as P from './prices.ts'

const market = {
  items: [
    [P.DIVINE, '신성한 오브', 'Divine Orb'],
    [P.EXALTED, '엑잘티드 오브'],
    [P.CHAOS, '카오스 오브'],
    ['x/A', '완벽한 룬'],
    ['x/B', '값싼 룬'],
  ],
  // 디바인 1 = 엑잘 300, 카오스 1 = 엑잘 12
  pairs: [
    [0, 1, 10, 3000],
    [1, 2, 1200, 100],
    [3, 1, 1, 900], // 거래 1건짜리 튀는 값
    [0, 3, 20, 10], // 디바인 시장이 더 큼 → 1개 = 2디바인
    [2, 0, 2600, 100], // 카오스-디바인 시장은 환율에 영향 없음
    [4, 1, 500, 5],
  ].flat(),
}
const list = P.itemList(market)
const by = Object.fromEntries(list.map((i) => [i.id, i]))

test('시장마다 실제 비율과 엑잘티드 환산값을 따로 둠', () => {
  assert.deepEqual(by['x/A'].deals, [
    { base: P.DIVINE, price: 2, exalted: 600, amount: 10, range: undefined, before: undefined },
    { base: P.EXALTED, price: 900, exalted: 900, amount: 1, range: undefined, before: undefined },
  ])
  assert.equal(by['x/B'].deals[0].price, 0.01)
})

test('최저·최고 비율은 어느 쪽에서 보든 1개당 기준 화폐 개수', () => {
  const items = [
    [P.EXALTED, 'e'],
    ['x/A', 'a'],
    ['x/B', 'b'],
  ]
  const pairs = [1, 0, 10, 700, 0, 2, 700, 10]
  const found = P.itemList({ items, pairs, ranges: [51, 88, 1 / 88, 1 / 51] })
  for (const id of ['x/A', 'x/B']) {
    const range = found.find((i) => i.id === id).deals[0].range
    assert.deepEqual(range.map(Math.round), [51, 88])
  }
})

test('엑잘티드도 다른 화폐로 얼마인지 나옴', () => {
  const deals = Object.fromEntries(by[P.EXALTED].deals.map((d) => [d.base, d.price]))
  assert.deepEqual(deals, { [P.DIVINE]: 1 / 300, [P.CHAOS]: 1 / 12 })
})

test('데이터가 비거나 환율이 없어도 오류가 없음', () => {
  assert.deepEqual(P.itemList({ items: [], pairs: [] }), [])
  const only = {
    items: [
      [P.DIVINE, 'd'],
      ['x/A', 'a'],
    ],
    pairs: [0, 1, 1, 5],
  }
  assert.deepEqual(P.itemList(only), [])
})

test('띄어쓰기를 무시하고 영어 이름과 줄임말로도 찾음', () => {
  const names = (q) => P.search(list, q).map((i) => i.name)
  assert.deepEqual(names('디바인'), ['신성한 오브'])
  assert.deepEqual(names('divine orb'), ['신성한 오브'])
  assert.deepEqual(names('완벽한룬'), ['완벽한 룬'])
  assert.deepEqual(names('딥'), ['신성한 오브'])
  assert.deepEqual(names('완벽 룬'), ['완벽한 룬'])
  assert.deepEqual(names('카옵'), ['카오스 오브'])
  assert.equal(names('').length, list.length)
  assert.deepEqual(names('없는말'), [])
})

test('정렬은 시장 가격이나 거래량으로 하고 거래가 없는 품목은 맨 뒤', () => {
  const names = (by, up) => P.sortItems(list, { by, up }).map((i) => i.name)
  assert.deepEqual(names(P.DIVINE, false).slice(0, 2), ['완벽한 룬', '카오스 오브'])
  assert.deepEqual(names(P.DIVINE, true).slice(0, 2), ['엑잘티드 오브', '카오스 오브'])
  for (const up of [true, false])
    assert.deepEqual(names(P.DIVINE, up).slice(3).sort(), ['값싼 룬', '신성한 오브'])
  assert.equal(names('amount', false)[0], '엑잘티드 오브')
  assert.equal(P.sortItems(list, null), list)
})

test('1보다 싼 품목은 비율을 뒤집음', () => {
  assert.deepEqual(P.ratio(313.91), ['1', '313.9'])
  assert.deepEqual(P.ratio(0.01), ['100', '1'])
})

test('추이는 마지막 시각 기준으로 자르고 빈 값은 유지', () => {
  const trend = { ids: ['a'], hours: [3600, 7200, 10800], prices: [[1, null, 3]] }
  assert.deepEqual(P.trendPoints(trend, 'a', 1), [
    { hour: 7200, value: null },
    { hour: 10800, value: 3 },
  ])
  assert.equal(P.trendPoints(trend, 'a', 0).length, 3)
})

test('24시간 변화는 마지막 값과 24시간 전 값을 비교', () => {
  const hours = Array.from({ length: 30 }, (_, i) => i * 3600)
  const trend = { ids: ['a'], hours, prices: [hours.map((_, i) => (i < 6 ? 100 : 150))] }
  assert.deepEqual(P.change24h(trend, 'a'), { now: 150, before: 100 })
  assert.equal(P.change24h(trend, '없음').before, null)
})

test('시즌 비교는 시작부터 24시간씩 묶어 가운데 값을 씀', () => {
  const hours = [0, 1, 2, 24, 72].map((h) => 1000 + h * 3600)
  const trend = { ids: ['a'], hours, prices: [[1, 9, 3, 5, null]] }
  assert.deepEqual(P.seasonDays(trend, 'a'), [3, 5, null, null])
})

test('눈금은 값 범위를 감쌈', () => {
  assert.deepEqual(P.ticks(31, 314), [0, 100, 200, 300, 400])
  assert.deepEqual(P.ticks(5, 5), [4, 6])
  for (const [a, b] of [
    [0.3, 5.1],
    [599, 667],
    [12.8, 13.3],
  ]) {
    const t = P.ticks(a, b)
    assert.ok(t[0] <= a && t.at(-1) >= b && t.length <= 7, String(t))
  }
})

test('많이 움직인 화폐는 거래가 큰 같은 시장끼리 비교하고 거래가 적으면 뺌', () => {
  const items = [
    [P.DIVINE, 'd'],
    [P.EXALTED, 'e'],
    ...['up', 'down', 'thin', 'new'].map((n) => [n, n]),
  ]
  const rows = [
    // [a, b, 지금 a, 지금 b, 24시간 전 a, 24시간 전 b]. 1디바인은 300 → 200엑잘
    [0, 1, 1000, 300000, 1000, 200000],
    [2, 0, 100, 200, 100, 200], // 디바인 값은 같아도 엑잘로는 400 → 600
    [2, 1, 100, 1, 100, 99999], // 거래가 작은 시장은 무시
    [3, 1, 100, 40000, 100, 80000],
    [4, 1, 5, 500000, 5, 50000], // 5개만 거래
    [5, 1, 100, 90000, 0, 0], // 24시간 전 거래 없음
  ]
  const m = P.movers(
    P.itemList({
      items,
      pairs: rows.flatMap((r) => r.slice(0, 4)),
      before: rows.flatMap((r) => r.slice(4)),
    }),
  )
  const flat = (list) => list.map((x) => [x.item.id, x.before, x.now, x.change])
  assert.deepEqual(flat(m.up), [
    [P.DIVINE, 200, 300, 0.5],
    ['up', 400, 600, 0.5],
  ])
  assert.deepEqual(flat(m.down), [['down', 800, 400, -0.5]])
  // 예전에 저장된 시세에는 24시간 전 값이 없음
  assert.deepEqual(P.movers(list), { up: [], down: [] })
})

test('단어 앞 글자를 이어 쓴 말로도 찾고, 그대로 들어 있는 말이 먼저', () => {
  const items = ['빛의 징조', '좌측 소멸의 징조', '소멸의 오브', '완벽한 쥬얼러 오브'].map(
    (name) => ({
      id: name,
      name,
      english: '',
      deals: [],
    }),
  )
  const names = (q) => P.search(items, q).map((i) => i.name)
  assert.deepEqual(names('빛징'), ['빛의 징조'])
  assert.deepEqual(names('소멸징'), ['좌측 소멸의 징조'])
  assert.deepEqual(names('완쥬'), ['완벽한 쥬얼러 오브'])
  assert.deepEqual(names('소멸'), ['좌측 소멸의 징조', '소멸의 오브'])
  assert.deepEqual(names('징빛'), [])
})
