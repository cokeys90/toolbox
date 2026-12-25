import test from 'node:test'
import assert from 'node:assert/strict'
import { category } from './category.ts'
import { CHAOS, DIVINE, EXALTED } from './prices.ts'
import { gaps, prompts, spreads } from './promptText.ts'

const RATE = { [EXALTED]: 1, [DIVINE]: 300, [CHAOS]: 12 }
const deal = (base, exalted, amount) => ({ base, price: exalted / RATE[base], exalted, amount })
const item = (id, name, ...deals) => ({ id, name, english: '', deals })
const items = [
  item(DIVINE, '신성한 오브', deal(EXALTED, 300, 100), deal(CHAOS, 360, 100)),
  item(CHAOS, '카오스 오브', deal(EXALTED, 12, 1000)),
  item('x/OmenA', '엑잘이 싼 징조', deal(DIVINE, 300, 50), deal(EXALTED, 180, 50)),
  item('x/OmenB', '값이 같은 징조', deal(DIVINE, 300, 50), deal(EXALTED, 295, 50)),
  item('x/OmenC', '거래 적은 징조', deal(DIVINE, 300, 1), deal(EXALTED, 100, 50)),
]

test('1디바인짜리를 180엑잘에 살 수 있으면 찾음. 차이가 작거나 거래가 적으면 뺌', () => {
  const found = gaps(items, 300)
  assert.deepEqual(
    found.map((g) => [g.item.name, g.low.base, g.high.base]),
    [['엑잘이 싼 징조', EXALTED, DIVINE]],
  )
  assert.ok(Math.abs(found[0].gain - 2 / 3) < 1e-9)
})

test('프롬프트마다 시장별 비율과 사고팔 화폐가 들어감', () => {
  const list = prompts({ league: 'L', hour: 0, items })
  assert.equal(list.length, 4)
  for (const p of list.slice(0, 3))
    assert.ok(
      p.text.includes(
        '엑잘이 싼 징조 | 의식 | 180엑잘 (1시간 50개) | 1디바인 (=300엑잘, 1시간 50개) | - | 엑잘 | 디바인 | 66.7%',
      ),
    )
})

test('같은 화폐로 1:51과 1:88에 거래된 품목을 찾고, 폭이 좁거나 값이 한쪽에 몰리면 뒤로 보냄', () => {
  const ranged = (id, price, range) => item(id, id, { ...deal(EXALTED, price, 50), price, range })
  const list = [
    ...items,
    ranged('x/Narrow', 70, [68, 72]),
    ranged('x/NoStep', 2, [1, 3]),
    ranged('x/Mistake', 100, [1, 283]),
    ranged('x/Rare', 52, [51, 88]),
    ranged('x/Wide', 70, [51, 88]),
  ]
  assert.deepEqual(
    spreads(list, 300).map((s) => s.item.id),
    ['x/Wide', 'x/Rare'],
  )
  const text = prompts({ league: 'L', hour: 0, items: list })[3].text
  assert.ok(text.includes('x/Wide | 화폐 | 엑잘 | 51엑잘 | 70엑잘 | 88엑잘 | 50개'))
})

test('환율을 모르면 프롬프트를 만들지 않음', () => {
  assert.deepEqual(prompts({ league: 'L', hour: 0, items: [] }), [])
})

test('분류는 식별자로 가림', () => {
  const names = { [EXALTED]: '화폐', 'x/OmenOnChaos': '의식', 'x/StrongboxKey': '화폐' }
  for (const [id, name] of Object.entries(names)) assert.equal(category(id), name)
})
