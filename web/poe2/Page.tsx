import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { Footer, Layout, Link } from '../src/Layout'
import {
  BASES,
  CHAOS,
  DIVINE,
  EXALTED,
  amountOf,
  change24h,
  format,
  itemList,
  ratio,
  search,
  seasonDays,
  sortItems,
  trendPoints,
  type Item,
  type PastSeason,
  type Sort,
  type Trend,
} from './prices'
import { category } from './category'
import { Icon } from './Icon'
import { loadOrder, moveTo, saveOrder } from './order'
import { Prompts } from './Prompts'
import { SeasonCompare, SeasonTable } from './SeasonCompare'
import { slideTiles, useReorder } from './slide'
import { load, type Snapshot } from './store'
import { Tabs } from './Tabs'
import { TrendChart } from './TrendChart'

const SHORT: Record<string, string> = { [EXALTED]: '엑잘', [DIVINE]: '디바인', [CHAOS]: '카오스' }
type View = number | 'compare'
const VIEWS: { label: string; value: View }[] = [
  { label: '시즌 비교', value: 'compare' },
  { label: '24시간', value: 24 },
  { label: '7일', value: 24 * 7 },
  { label: '이번 시즌', value: 0 },
]
// 수집이 이만큼 밀리면 알림. 1시간 묶음이 끝난 뒤 받으므로 평소에도 1~2시간 전 값
const LATE_MS = 4 * 3600_000
const ROWS = 20

type State =
  { status: 'loading' | 'error' } | { status: 'ready'; data: Snapshot; notice: string | null }

const when = (sec: number, options: Intl.DateTimeFormatOptions) =>
  new Date(sec * 1000).toLocaleString('ko-KR', options)

export default function Page() {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let off = false
    load().then(
      ({ data, stale }) => {
        if (off) return
        const late = Date.now() - data.hour * 1000 > LATE_MS
        const notice = stale
          ? '새 시세를 받지 못해 이전에 저장된 값을 보여 주고 있어요.'
          : late
            ? '시세 갱신이 늦어지고 있어요. 기준 시각을 확인하세요.'
            : null
        setState({ status: 'ready', data, notice })
      },
      () => !off && setState({ status: 'error' }),
    )
    return () => {
      off = true
    }
  }, [attempt])

  const data = state.status === 'ready' ? state.data : null
  return (
    <Layout wide nav={[{ href: '/', label: '전체 도구' }]}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 text-sm text-muted">
        <h1 className="text-2xl font-extrabold tracking-tight text-fg">PoE2 화폐 시세</h1>
        {data && (
          <p>
            {data.league}, {when(data.hour, { month: 'long', day: 'numeric', hour: 'numeric' })}{' '}
            거래 기준, 등락은 24시간 전과 비교
          </p>
        )}
      </div>

      {state.status === 'ready' && state.notice && (
        <p role="status" className="mt-4 border-l-3 border-brand bg-brand-soft px-4 py-2.5 text-sm">
          {state.notice}
        </p>
      )}
      {state.status === 'loading' && (
        <p role="status" className="mt-10 min-h-150 text-muted">
          시세를 불러오는 중이에요.
        </p>
      )}
      {state.status === 'error' && (
        <div role="alert" className="mt-10 min-h-150">
          <p>시세를 불러오지 못했어요. 인터넷 연결을 확인하고 다시 시도하세요.</p>
          <button
            className="mt-4 min-h-11 rounded-sm bg-fg px-5 font-bold text-bg"
            onClick={() => {
              setState({ status: 'loading' })
              setAttempt((n) => n + 1)
            }}
          >
            다시 불러오기
          </button>
        </div>
      )}
      {data && <Dashboard data={data} />}

      <Footer>
        <span>시세: GGG 공식 화폐 교환소 데이터, 1시간 단위</span>
        <span>품목 이름: RePoE</span>
        <a href="/licenses.txt">오픈소스 고지</a>
        <span className="basis-full">
          GGG와 무관한 개인 제작 도구예요. This product isn&apos;t affiliated with or endorsed by
          Grinding Gear Games in any way.
        </span>
      </Footer>
    </Layout>
  )
}

/** 대표 화폐 하나를 그리는 데 필요한 값. 시세를 받았을 때 한 번만 계산 */
type Major = {
  id: string
  name: string
  now: number | null
  before: number | null
  spark: string
  days: (number | null)[]
}

function Dashboard({ data }: { data: Snapshot }) {
  const { trend } = data
  const items = useMemo(() => itemList(data.market), [data])
  const majors = useMemo(
    () =>
      trend.ids.map((id): Major => {
        const name = id === DIVINE ? SHORT[id] : items.find((x) => x.id === id)?.name
        const { now, before } = change24h(trend, id)
        return {
          id,
          name: name ?? id.split('/').pop()!,
          now,
          before,
          spark: sparkPath(trend, id),
          days: seasonDays(trend, id),
        }
      }),
    [trend, items],
  )
  const [open, setOpen] = useState<string | null>(DIVINE)
  const [order, setOrder] = useState(() => loadOrder(trend.ids))
  // 다른 화폐를 펼쳐도 고른 그래프와 비교 시즌이 유지되게 여기서 관리
  const [view, setView] = useState<View>('compare')
  const [season, setSeason] = useState('')
  const [past, setPast] = useState<PastSeason[]>([])
  const grid = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch('/poe2/history.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(setPast, (e) => console.warn('season history:', e))
  }, [])

  const toggle = useCallback((id: string) => {
    slideTiles(grid.current!, () => {
      flushSync(() => setOpen((o) => (o === id ? null : id)))
      // 커진 칸이 화면 밖으로 밀려나면 보이는 곳까지 옮김 (휴대폰)
      grid
        .current!.querySelector('[aria-expanded=true]')
        ?.closest('[data-id]')
        ?.scrollIntoView({ block: 'nearest' })
    })
  }, [])
  const reorder = useCallback((id: string, over: string) => {
    slideTiles(grid.current!, () => {
      flushSync(() => setOrder((ids) => moveTo(ids, id, over)))
      // 칸이 옮겨지면 브라우저가 선 그리기 효과를 처음부터 다시 틀어서 바로 끝냄
      for (const line of grid.current!.querySelectorAll('.draw'))
        line.getAnimations().forEach((a) => a.finish())
    })
  }, [])
  useReorder(grid, reorder)
  useEffect(() => saveOrder(order), [order])
  const opened = majors.find((m) => m.id === open)

  return (
    <>
      <section aria-label="대표 화폐와 접속자" className="mt-6">
        <div
          ref={grid}
          className="grid grid-flow-dense auto-rows-[208px] grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:auto-rows-[200px] lg:grid-cols-5 lg:gap-x-8"
        >
          {order
            .map((id) => majors.find((m) => m.id === id)!)
            .map((m) => (
              <Tile key={m.id} major={m} open={m.id === open} onToggle={toggle}>
                {m.id === open && (
                  <>
                    <Tabs label="그래프 종류" options={VIEWS} value={view} onChange={setView} />
                    <div className="mt-2">
                      {view === 'compare' ? (
                        <SeasonCompare
                          id={m.id}
                          now={m.days}
                          past={past}
                          picked={season}
                          onPick={setSeason}
                        />
                      ) : (
                        <TrendChart
                          key={view}
                          points={trendPoints(trend, m.id, view)}
                          name={m.name}
                        />
                      )}
                    </div>
                  </>
                )}
              </Tile>
            ))}
          <Players data={data} />
        </div>
        <p id="reorder" className="mt-4 text-sm text-muted">
          칸을 끌어서 순서를 바꿀 수 있어요. 휴대폰에서는 길게 누른 뒤 끄세요.
          <span className="sr-only"> 키보드는 Shift와 좌우 화살표를 쓰세요.</span>
        </p>
        {opened && past.length > 0 && (
          <details className="mt-1 text-sm">
            <summary className="min-h-11 cursor-pointer py-2.5 text-muted">
              {opened.name} 시즌별 값을 표로 보기
            </summary>
            <SeasonTable id={opened.id} now={opened.days} past={past} />
          </details>
        )}
      </section>

      <PriceTable items={items}>
        <Prompts data={data} items={items} />
      </PriceTable>
    </>
  )
}

/** 24시간 전 시세와의 차이. 큰 칸에서는 단위와 24시간 전 값까지 보여 줌 */
function Change({
  now,
  before,
  open,
}: {
  now: number | null
  before: number | null
  open: boolean
}) {
  if (now === null || !before) return null
  const rounded = Math.round((now / before - 1) * 1000) / 10
  const [mark, word, color] =
    rounded > 0
      ? ['▲', '오름', 'text-up']
      : rounded < 0
        ? ['▼', '내림', 'text-down']
        : ['', '변화 없음', 'text-muted']
  return (
    <span className={`whitespace-nowrap ${open ? 'text-sm' : 'text-xs'}`}>
      <span className={`font-semibold ${color}`}>
        <span aria-hidden="true">{mark} </span>
        <span className="sr-only">24시간 전보다 {word} </span>
        {format(Math.abs(now - before))}
        {open && '엑잘'} ({Math.abs(rounded)}%)
      </span>
      {open && <span className="ml-2 text-muted">24시간 전 {format(before)}엑잘</span>}
    </span>
  )
}

type TileProps = {
  major: Major
  open: boolean
  onToggle: (id: string) => void
  children: ReactNode
}

/** 대표 화폐 한 칸. 누르면 그 자리에서 가로세로 두 칸씩(4칸)으로 커짐 */
const Tile = memo(function Tile({ major, open, onToggle, children }: TileProps) {
  const { id, name, now, before, spark } = major
  const value = (
    <span
      className={`flex w-full ${open ? 'mt-1 flex-col gap-y-1.5' : 'mt-0.5 items-baseline justify-between gap-x-2'}`}
    >
      <b className={open ? 'text-5xl leading-none font-extrabold tracking-tight' : 'text-xl'}>
        {now === null ? '-' : format(now)}
        {open && <span className="ml-2 text-xl tracking-normal">엑잘</span>}
      </b>
      <Change now={now} before={before} open={open} />
    </span>
  )
  return (
    <div
      data-id={id}
      className={`relative flex min-w-0 scroll-my-4 flex-col border-t bg-surface pt-3 data-drag:z-10 data-drag:shadow-xl ${open ? 'col-span-2 row-span-2 border-fg' : 'border-line hover:border-fg'}`}
    >
      <button
        aria-expanded={open}
        aria-describedby="reorder"
        onClick={() => onToggle(id)}
        className={`flex cursor-pointer touch-manipulation flex-col text-left select-none [-webkit-touch-callout:none] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand ${open ? 'shrink-0' : 'min-h-0 flex-1'}`}
      >
        <span className={`flex w-full items-center ${open ? 'gap-x-4' : 'gap-x-1.5'}`}>
          <Icon id={id} className={open ? 'size-16' : 'size-6 sm:size-7'} />
          <span className="min-w-0 flex-1">
            <span className={`block truncate text-sm ${open ? 'font-semibold' : 'text-muted'}`}>
              {name}
              {open && ' 1개 '}
              {open && <Tag id={id} />}
            </span>
            {!open && <Tag id={id} />}
            {open && value}
          </span>
        </span>
        {!open && value}
        {!open && (
          <svg
            viewBox="0 0 200 82"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="mt-3 min-h-0 w-full flex-1"
          >
            <path
              d={spark}
              className="fill-none stroke-faint"
              strokeWidth={1.5}
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        )}
      </button>
      {open && <div className="mt-1 min-w-0 shrink-0">{children}</div>}
    </div>
  )
})

/** 최근 7일 작은 선. 값은 옆 숫자가 알려 주므로 보조 그림 */
function sparkPath(trend: Trend, id: string) {
  const values = trendPoints(trend, id, 24 * 7).flatMap((p) => (p.value === null ? [] : [p.value]))
  const min = Math.min(...values)
  const span = Math.max(...values) - min || 1
  return values
    .map((v, i) => {
      const x = (i / Math.max(1, values.length - 1)) * 200
      return `${i ? 'L' : 'M'}${x.toFixed(1)} ${(78 - ((v - min) / span) * 74).toFixed(1)}`
    })
    .join('')
}

/** 게임 화폐 교환소의 분류 */
const Tag = ({ id }: { id: string }) => (
  <span className="inline-block rounded-sm border border-line px-1.5 text-xs leading-4.5 font-normal whitespace-nowrap text-muted">
    {category(id)}
  </span>
)

const COLUMNS = [
  ...BASES.map((b) => ({ by: b, label: SHORT[b] })),
  { by: 'amount', label: '1시간 거래량' },
]

function PriceTable({ items, children }: { items: Item[]; children: ReactNode }) {
  const [query, setQuery] = useState('')
  const [rows, setRows] = useState(ROWS)
  const [sort, setSort] = useState<Sort>(null)
  const found = useMemo(() => sortItems(search(items, query), sort), [items, query, sort])
  // 큰 순서 → 작은 순서 → 원래 순서
  const press = (by: string) => {
    setSort((s) => (s?.by !== by ? { by, up: false } : s.up ? null : { by, up: true }))
    setRows(ROWS)
  }

  return (
    <section aria-labelledby="all" className="mt-14">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h2 id="all" className="text-xl font-bold">
            화폐 찾기
          </h2>
          <p className="mt-1 text-sm text-muted">
            1개를 바꿀 때 받는 개수예요. 24.5 : 1은 24.5개를 내고 1개를 받는다는 뜻이고, 작은 글씨는
            엑잘로 친 값이에요.
          </p>
        </div>
        <div className="w-full sm:w-72">
          <label htmlFor="q" className="sr-only">
            화폐 이름
          </label>
          <input
            id="q"
            type="search"
            autoComplete="off"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setRows(ROWS)
            }}
            placeholder="한글, 영어, 줄임말"
            className="block h-11 w-full rounded-sm border border-faint bg-bg px-3 placeholder:text-faint focus:border-fg focus:outline-2 focus:outline-fg"
          />
        </div>
      </div>
      {children}
      <p role="status" className="sr-only">
        {query && `${found.length}개 찾음`}
      </p>
      {found.length ? (
        <table className="mt-4 w-full text-right text-sm tabular-nums">
          <thead className="text-muted">
            <tr>
              <th className="py-2 text-left font-normal">화폐</th>
              {COLUMNS.map(({ by, label }) => {
                const on = sort?.by === by
                return (
                  <th
                    key={by}
                    aria-sort={on ? (sort.up ? 'ascending' : 'descending') : undefined}
                    className={`pl-2 font-normal ${by === 'amount' ? 'max-sm:hidden' : ''}`}
                  >
                    <button
                      onClick={() => press(by)}
                      className={`min-h-11 cursor-pointer whitespace-nowrap hover:text-fg focus-visible:outline-2 focus-visible:outline-brand ${on ? 'font-semibold text-fg' : ''}`}
                    >
                      {label} <span aria-hidden="true">{on ? (sort.up ? '↑' : '↓') : '↕'}</span>
                    </button>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {found.slice(0, rows).map((i) => (
              <tr key={i.id} className="border-t border-line align-top">
                <th className="py-2.5 text-left font-semibold">
                  <span className="flex gap-x-2.5">
                    <Icon id={i.id} className="mt-0.5 size-6 sm:size-7" />
                    <span className="min-w-0">
                      {i.name} <Tag id={i.id} />
                      {i.english && (
                        <span className="block text-xs font-normal text-muted">{i.english}</span>
                      )}
                    </span>
                  </span>
                </th>
                {BASES.map((b) => (
                  <Cell key={b} item={i} base={b} />
                ))}
                <td className="py-2.5 pl-2 text-muted max-sm:hidden">
                  {amountOf(i).toLocaleString('ko-KR')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="mt-6 border-t border-line pt-6 text-muted">
          찾는 화폐가 없어요. 이름 일부만 넣어 보세요. 최근 1시간 거래가 없으면 나오지 않아요.
        </p>
      )}
      {found.length > rows && (
        <button
          onClick={() => setRows((n) => n + 50)}
          className="mt-4 min-h-11 w-full rounded-sm border border-line text-sm font-semibold hover:border-fg focus-visible:outline-2 focus-visible:outline-brand"
        >
          더 보기 ({found.length - rows}개 남음)
        </button>
      )}
    </section>
  )
}

/** 게임 교환소 비율 그대로. 1보다 싼 화폐는 "24.5 : 1" 처럼 몇 개가 필요한지로 표시 */
function Cell({ item, base }: { item: Item; base: string }) {
  const deal = item.deals.find((d) => d.base === base)
  if (!deal) return <td className="py-2.5 pl-2 text-faint">-</td>
  const [left, right] = ratio(deal.price)
  return (
    <td className="py-2.5 pl-2">
      <span className="font-semibold whitespace-nowrap">
        {left === '1' ? right : `${left} : 1`}
      </span>
      {base !== EXALTED && item.id !== EXALTED && (
        <span className="block text-xs text-muted">{format(deal.exalted)}</span>
      )}
    </td>
  )
}

function Players({ data }: { data: Snapshot }) {
  return (
    <div className="relative col-span-2 flex flex-col border-t border-line bg-surface pt-3">
      <p className="text-sm text-muted">
        스팀 접속자
        {data.players &&
          ` (${when(data.playersAt, { hour: '2-digit', minute: '2-digit', hour12: false })})`}
      </p>
      <p className="mt-0.5 text-xl font-bold">
        {data.players ? `${data.players.toLocaleString('ko-KR')}명` : '확인 안 됨'}
      </p>
      <p className="mt-2 flex flex-wrap gap-x-5 text-sm">
        <Link className="py-2.5" href="https://steamdb.info/app/2694490/charts/">
          SteamDB 추세
        </Link>
        <Link className="py-2.5" href="https://steamcharts.com/app/2694490">
          Steam Charts 추세
        </Link>
      </p>
    </div>
  )
}
