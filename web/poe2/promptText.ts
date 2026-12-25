// Claude에게 붙여 넣을 프롬프트. 화면 목록은 일부만 보이므로 필요한 시세를 골라 글에 함께 넣음
import { category } from './category.ts'
import { BASES, CHAOS, DIVINE, EXALTED, format, type Deal, type Item } from './prices.ts'

export type Prompt = { title: string; summary: string; text: string }
type Source = { league: string; hour: number; items: Item[] }

const NAME: Record<string, string> = { [EXALTED]: '엑잘', [DIVINE]: '디바인', [CHAOS]: '카오스' }
const ROWS = 40
const SITE = 'https://toolbox.cokeys90.dev/poe2/'

/** 1개 값. 기준 화폐 1개보다 싸면 "3.2개에 1디바인" 처럼 뒤집음 */
const at1 = (price: number, base: string) =>
  price >= 1 ? `${format(price)}${base}` : `${format(1 / price)}개에 1${base}`

/** 교환소 비율 그대로 쓰고 엑잘로 바꾼 값을 덧붙임. 예: "23.9카오스 (=319.8엑잘, 1시간 30개)" */
const at = (d?: Deal) => {
  if (!d) return '-'
  const price = at1(d.price, NAME[d.base])
  const same = d.base === EXALTED && d.price >= 1 ? '' : `=${format(d.exalted)}엑잘, `
  return `${price} (${same}1시간 ${d.amount.toLocaleString('ko-KR')}개)`
}

/**
 * 어떤 화폐로 거래하느냐에 따라 값이 다른 품목. 차이가 크고 양쪽 거래액이 많은 순서.
 * 거래가 적은 시장은 우연한 값이라 뺌
 */
export function gaps(items: Item[], divine: number) {
  return items
    .flatMap((item) => {
      // 디바인·카오스는 서로 바꾸는 환율이라 품목으로 세지 않음
      if (BASES.includes(item.id)) return []
      const deals = item.deals
        .filter((d) => d.amount >= 10 && d.exalted * d.amount >= divine)
        .sort((a, b) => a.exalted - b.exalted)
      const [low, high] = [deals[0], deals[deals.length - 1]]
      if (deals.length < 2 || high.exalted < low.exalted * 1.1) return []
      const room = Math.min(low.exalted * low.amount, high.exalted * high.amount)
      return [{ item, low, high, gain: high.exalted / low.exalted - 1, room }]
    })
    .sort((a, b) => b.gain * b.room - a.gain * a.room)
}

/**
 * 같은 화폐로도 싸게 팔리고 비싸게도 팔리는, 거래가 뜸한 시장.
 * 주문을 한 칸(1개)씩 앞질러 걸고도 20% 넘게 남아야 함. 값이 네 배 넘게 벌어지면 실수로 보고 뺌.
 * 개당 남는 엑잘 × 거래량 순서. 평균이 한쪽 끝에 붙어 있으면 반대쪽은 어쩌다 나온 값이라 뒤로 감
 */
export function spreads(items: Item[], divine: number) {
  return items
    .flatMap((item) =>
      BASES.includes(item.id)
        ? []
        : item.deals.flatMap((deal) => {
            const { price, exalted, amount, range } = deal
            if (!range || amount < 20 || amount > 1000 || exalted * amount < divine) return []
            const [low, high] = range
            if (low < 1 || high - 1 < (low + 1) * 1.2 || high > low * 4) return []
            const margin = (Math.min(price - low, high - price) / price) * exalted
            return [{ item, deal, low, high, score: margin * amount }]
          }),
    )
    .sort((a, b) => b.score - a.score)
}

const CROSS = `Path of Exile 2 화폐 교환소에서는 같은 품목도 어떤 화폐로 거래하느냐에 따라 값이 달라.
예를 들어 1디바인이 300엑잘일 때, 어떤 품목이 디바인으로는 1개에 1디바인인데 엑잘로는 180엑잘이면 엑잘로 사는 게 120엑잘 싸고, 팔 때는 디바인으로 받는 게 120엑잘 비싸.
아래 시세에서 이런 품목을 찾아 줘.`
const SPREAD = `Path of Exile 2 화폐 교환소에서 거래가 뜸한 품목은 사려는 주문과 팔려는 주문의 값이 많이 벌어져 있어.
예를 들어 어떤 품목을 사려는 맨 앞 주문이 1 : 51엑잘이고 팔려는 맨 앞 주문이 1 : 88엑잘이면, 나는 1 : 52에 사는 주문을 걸어 먼저 사고 1 : 87에 파는 주문을 걸어 먼저 팔 수 있어. 1개에 35엑잘이 남아.
아래 시세에서 이런 품목을 찾아 줘.`

export function prompts({ league, hour, items }: Source): Prompt[] {
  const divineDeals = items.find((i) => i.id === DIVINE)?.deals
  const divine = divineDeals?.find((d) => d.base === EXALTED)?.price
  const direct = divineDeals?.find((d) => d.base === CHAOS)?.price
  const chaos = items.find((i) => i.id === CHAOS)?.deals.find((d) => d.base === EXALTED)?.price
  if (!divine || !chaos) return []
  const time = new Date(hour * 1000).toLocaleString('ko-KR', {
    timeZone: 'Asia/Seoul',
    dateStyle: 'long',
    timeStyle: 'short',
  })
  const table = (head: string, rows: string[]) =>
    `${head}\n${rows.length ? rows.join('\n') : '(지금은 조건에 맞는 품목이 없음)'}`
  const crossRows = gaps(items, divine)
    .slice(0, ROWS)
    .map(({ item, low, high, gain }) =>
      [
        item.name,
        category(item.id),
        ...BASES.map((b) => at(item.deals.find((d) => d.base === b))),
        NAME[low.base],
        NAME[high.base],
        `${format(gain * 100)}%`,
      ].join(' | '),
    )

  const cross = table(
    '품목 | 분류 | 엑잘로 | 디바인으로 | 카오스로 | 가장 싸게 사는 화폐 | 가장 비싸게 파는 화폐 | 차이',
    crossRows,
  )
  const spread = table(
    '품목 | 분류 | 거래 화폐 | 최저 | 평균 | 최고 | 1시간 거래량',
    // 가진 화폐와 예산에 따라 볼 품목이 달라 자르지 않음 (약 200줄)
    spreads(items, divine).map(({ item, deal, low, high }) =>
      [
        item.name,
        category(item.id),
        NAME[deal.base],
        ...[low, deal.price, high].map((v) => at1(v, NAME[deal.base])),
        `${deal.amount.toLocaleString('ko-KR')}개`,
      ].join(' | '),
    ),
  )

  const write = (
    title: string,
    summary: string,
    mine: string,
    goal: string,
    steps: string,
    [intro, data] = [CROSS, cross],
  ): Prompt => ({
    title,
    summary,
    text: `${intro}

[내 상황] (보내기 전에 고치기)
${mine}

[찾을 것: ${title}]
${goal}

[답하는 형식]
좋은 순서로 5개까지, 각각 이렇게 써 줘.
1. 품목 이름: 한 줄 요약 (몇 엑잘 이득, 몇 %)
${steps}
게임에서 확인할 비율: 이 비율보다 나쁘면 이득이 없다는 기준값
주의: 거래량이 적거나 값이 튄 것 같으면 한 줄로

[지킬 것]
- 시세는 ${time}부터 1시간 동안 실제로 거래된 평균이야. 지금 주문 가격과 다를 수 있으니 이익을 확정처럼 말하지 마.
- 차이가 아주 큰데 한쪽 거래량이 적으면 실수로 거래된 값일 수 있어. 양쪽 거래량이 넉넉한 것을 먼저 골라.
- 개수는 정수로 쓰고, 이익은 다시 계산해서 검산해. 한 번에 그 시장 1시간 거래량의 10%를 넘기지 마.
- 교환할 때마다 골드가 드는데 계산에는 없어. 교환이 몇 번인지 알려 줘.
- 아래에 없는 가격은 지어내지 마. 맞는 품목이 없으면 없다고 해.
- 게임을 대신 조작하지 마. 거래는 내가 직접 해.

[시세] ${league} 리그. 품목 1개 값이고, = 뒤는 엑잘로 바꾼 값
1디바인 = ${format(divine)}엑잘, 1카오스 = ${format(chaos)}엑잘${direct ? `, 디바인과 카오스를 바로 바꾸면 1디바인 = ${format(direct)}카오스` : ''}
${data}

시세가 몇 시간 지났으면 ${SITE} 에서 다시 복사해 달라고 말해 줘.`,
  })

  return [
    write(
      '싸게 사서 비싸게 되팔기',
      '180엑잘에 사서 1디바인(300엑잘)에 파는 것처럼, 사는 화폐와 파는 화폐를 달리해 남기는 품목을 찾아요.',
      '- 가진 화폐: 디바인 5개',
      '가장 싼 화폐로 사서 가장 비싼 화폐로 팔고, 받은 화폐를 처음 화폐로 되돌렸을 때 남는 품목을 찾아.',
      `STEP 1. {가진 화폐} 몇 개를 {싸게 사는 화폐} 몇 개로 바꾸세요. 비율 몇 : 몇 (이미 그 화폐면 생략)
STEP 2. {싸게 사는 화폐} 몇 개로 {품목} 몇 개를 사세요. 비율 몇 : 몇
STEP 3. {품목} 몇 개를 {비싸게 파는 화폐} 몇 개에 파세요. 비율 몇 : 몇
STEP 4. {비싸게 파는 화폐}를 처음 화폐로 바꾸세요. 비율 몇 : 몇, 처음보다 몇 개 늘어남`,
    ),
    write(
      '싸게 살 수 있는 품목 찾기',
      '디바인으로 사면 비싼데 엑잘이나 카오스로 사면 싼 품목을 찾아요.',
      '- 가진 화폐: 디바인 5개\n- 사고 싶은 품목: 상관없음 (있으면 적기)',
      '내가 가진 화폐로 바로 사는 것보다, 다른 화폐로 바꿔서 사는 게 더 싼 품목을 찾아. 사고 싶은 품목을 적었으면 그것만 봐.',
      `STEP 1. {가진 화폐} 몇 개를 {싸게 사는 화폐} 몇 개로 바꾸세요. 비율 몇 : 몇
STEP 2. {싸게 사는 화폐} 몇 개로 {품목} 몇 개를 사세요. 비율 몇 : 몇
비교: 가진 화폐로 바로 샀을 때 드는 값`,
    ),
    write(
      '비싸게 팔 수 있는 품목 찾기',
      '엑잘로 팔면 싼데 디바인이나 카오스로 팔면 더 받는 품목을 찾아요.',
      '- 팔 품목과 개수: 상관없음 (있으면 적기)\n- 받고 싶은 화폐: 엑잘',
      '받고 싶은 화폐로 바로 파는 것보다, 다른 화폐로 팔아서 바꾸는 게 더 남는 품목을 찾아. 팔 품목을 적었으면 그것만 봐.',
      `STEP 1. {품목} 몇 개를 {비싸게 파는 화폐} 몇 개에 파세요. 비율 몇 : 몇
STEP 2. {비싸게 파는 화폐} 몇 개를 {받고 싶은 화폐} 몇 개로 바꾸세요. 비율 몇 : 몇
비교: 받고 싶은 화폐로 바로 팔았을 때 받는 값`,
    ),
    write(
      '사려는 값과 팔려는 값 사이에 끼어들기',
      '사려는 주문은 1 : 51, 팔려는 주문은 1 : 88이면 1 : 52에 사서 1 : 87에 팔아요. 거래가 뜸한 품목에서 찾아요.',
      '- 가진 화폐: 엑잘 1,000개',
      `한 품목을 같은 화폐로, 맨 앞 매수 주문보다 조금 비싸게 사고 맨 앞 매도 주문보다 조금 싸게 파는 거래를 찾아. 내가 가진 화폐로 거래되고 가진 양으로 여러 개 살 수 있는 품목을 먼저 봐.
아래 최저와 최고는 1시간 동안 거래된 가장 싼 값과 가장 비싼 값이야. 지금 걸린 주문은 아니니 후보를 고르는 데만 써.
후보마다 게임에서 맨 앞 매수 주문과 매도 주문의 비율을 나에게 물어보고, 내가 답하면 그 값으로 몇 대 몇에 걸지 다시 계산해 줘.`,
      `STEP 1. {화폐} 몇 개로 {품목} 몇 개를 사는 주문을 거세요. 비율 1 : 몇 (맨 앞 매수 주문보다 1 높게)
STEP 2. 사지면 {품목} 몇 개를 파는 주문을 거세요. 비율 1 : 몇 (맨 앞 매도 주문보다 1 낮게)
기다리는 동안: 다른 사람이 더 좋은 값에 걸면 어디까지 따라가도 남는지
안 팔리면: 맨 앞 매수 주문에 바로 팔았을 때 손해`,
      [SPREAD, spread],
    ),
  ]
}
