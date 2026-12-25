import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { format, ticks, type PastSeason } from './prices'
import { tab } from './tab'
import { useWidth } from './useWidth'

type Days = (number | null)[]
type Line = { key: string; label: string; days: Days; kind: 'now' | 'picked' | 'context' }
type Props = { id: string; now: Days; past: PastSeason[] }

const TABLE_DAYS = [1, 3, 7, 14, 30, 60, 90]
const H = 196
const PAD = { top: 12, right: 40, bottom: 26, left: 44 }
const STROKE = { now: 'stroke-brand', picked: 'stroke-fg', context: 'stroke-context' }

const lastDay = (days: Days) => days.reduce<number>((last, v, d) => (v === null ? last : d), -1)

/** picked 가 비어 있으면 바로 전 시즌과 비교 */
export function SeasonCompare(p: Props & { picked: string; onPick: (version: string) => void }) {
  const { id, now, past, picked, onPick } = p
  const other = past.find((s) => s.version === picked) ?? past[past.length - 1]
  const lines: Line[] = [
    { key: 'now', label: '지금', days: now, kind: 'now' },
    ...past.map((s): Line => ({
      key: s.version,
      label: s.version,
      days: s.prices[id] ?? [],
      kind: s === other ? 'picked' : 'context',
    })),
  ]

  // 같은 날끼리 비교한 한 문장
  const day = lastDay(now)
  const before = other?.prices[id]?.[day]
  const diff = before ? Math.round((now[day]! / before - 1) * 100) : null

  return (
    <>
      <CompareChart key={id} lines={lines} limit={Math.max(30, now.length + 10)} />
      <div className="flex flex-wrap items-center justify-between gap-x-3 text-sm">
        <div role="group" aria-label="비교할 시즌" className="flex">
          {past.map((s) => (
            <button
              key={s.version}
              aria-pressed={s === other}
              title={s.league}
              onClick={() => onPick(s.version)}
              className={tab}
            >
              {s.version}
            </button>
          ))}
        </div>
        <p className="text-muted">
          {diff === null
            ? '비교할 기록 없음'
            : diff === 0
              ? '같은 날 값이 비슷해요'
              : `같은 날보다 ${Math.abs(diff)}% ${diff > 0 ? '높아요' : '낮아요'}`}
        </p>
      </div>
    </>
  )
}

export function SeasonTable({ id, now, past }: Props) {
  const rows = [
    { label: '지금', days: now },
    ...past.map((s) => ({ label: `${s.version} ${s.league}`, days: s.prices[id] ?? [] })),
  ]
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-160 text-right tabular-nums">
        <thead className="text-muted">
          <tr>
            <th className="py-1.5 text-left font-normal">시즌</th>
            {TABLE_DAYS.map((d) => (
              <th key={d} className="py-1.5 pl-3 font-normal">
                {d}일째
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-t border-line">
              <th className="py-1.5 text-left font-normal">{r.label}</th>
              {TABLE_DAYS.map((d) => {
                const v = r.days[d - 1]
                return (
                  <td key={d} className="py-1.5 pl-3">
                    {v == null ? '-' : format(v)}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function CompareChart({ lines, limit }: { lines: Line[]; limit: number }) {
  const [box, width] = useWidth()
  const [active, setActive] = useState<number | null>(null)

  const cut = lines.map((l) => ({ ...l, days: l.days.slice(0, limit) }))
  const count = Math.max(2, ...cut.map((l) => l.days.length))
  const yTicks = ticks(0, Math.max(...cut.flatMap((l) => l.days.map((v) => v ?? 0))), 4)
  const top = yTicks[yTicks.length - 1]
  const plot = width - PAD.left - PAD.right
  const x = (day: number) => PAD.left + (day / (count - 1)) * plot
  const y = (v: number) => H - PAD.bottom - (v / top) * (H - PAD.top - PAD.bottom)
  const pathOf = (days: Days) => {
    let pen = 'M'
    return days
      .map((v, d) => {
        const part = v === null ? '' : `${pen}${x(d).toFixed(1)} ${y(v).toFixed(1)}`
        pen = v === null ? 'M' : 'L'
        return part
      })
      .join('')
  }

  // 선 끝 이름표. 서로 겹치면 아래로 조금씩 밀어냄
  const ends = cut
    .flatMap((l) => {
      const day = lastDay(l.days)
      return day < 0 ? [] : [{ ...l, day, labelY: y(l.days[day]!) }]
    })
    .sort((a, b) => a.labelY - b.labelY)
  ends.forEach((e, i) => {
    for (const prev of ends.slice(0, i))
      if (Math.abs(x(prev.day) - x(e.day)) < 40 && e.labelY - prev.labelY < 14)
        e.labelY = prev.labelY + 14
  })
  // 날짜 글자까지 밀려났으면 아래에서부터 다시 올림
  ends.reduceRight(
    (floor, e) => {
      e.labelY = Math.min(e.labelY, floor)
      return e.labelY > floor - 14 ? e.labelY - 14 : floor
    },
    H - PAD.bottom - 4,
  )

  const step = [1, 2, 5, 10, 20, 30, 60].find((s) => count / s <= (width < 480 ? 5 : 10)) ?? 90
  const xTicks = Array.from({ length: count }, (_, d) => d).filter(
    (d) => d === 0 || (d + 1) % step === 0,
  )
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left
    setActive(Math.min(count - 1, Math.max(0, Math.round(((px - PAD.left) / plot) * (count - 1)))))
  }
  const key = (e: KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (!by) return
    e.preventDefault()
    setActive((d) => Math.min(count - 1, Math.max(0, (d ?? 0) + by)))
  }

  const rows =
    active === null
      ? []
      : cut
          .flatMap((l) => (l.days[active] == null ? [] : [{ ...l, value: l.days[active] }]))
          .sort((a, b) => b.value - a.value)
  const tip = { w: 128, h: 30 + rows.length * 18 }
  const tipX =
    active === null ? 0 : x(active) + 12 + tip.w > width ? x(active) - 12 - tip.w : x(active) + 12

  return (
    <div ref={box} className="h-49">
      {width > 0 && (
        <svg
          width={width}
          height={H}
          role="img"
          tabIndex={0}
          aria-label="시즌별 값 비교 그래프. 자세한 값은 아래 표에 있음"
          className="block touch-pan-y text-xs outline-offset-4 focus-visible:outline-2 focus-visible:outline-brand"
          onPointerMove={move}
          onPointerDown={move}
          onPointerLeave={() => setActive(null)}
          onBlur={() => setActive(null)}
          onKeyDown={key}
        >
          {yTicks.map((v) => (
            <g key={v}>
              <line
                className="stroke-line"
                x1={PAD.left}
                x2={width - PAD.right}
                y1={y(v)}
                y2={y(v)}
              />
              <text
                className="fill-muted tabular-nums"
                x={PAD.left - 10}
                y={y(v) + 4}
                textAnchor="end"
              >
                {format(v)}
              </text>
            </g>
          ))}
          {xTicks.map((d) => (
            <text key={d} className="fill-muted" x={x(d)} y={H - 6} textAnchor="middle">
              {d + 1}일
            </text>
          ))}
          {/* 배경 시즌 → 고른 시즌 → 이번 시즌 순서로 위에 오게 그림 */}
          {(['context', 'picked', 'now'] as const).flatMap((kind) =>
            cut
              .filter((l) => l.kind === kind)
              .map((l) => (
                <path
                  key={l.key}
                  className={`fill-none ${STROKE[kind]} ${kind === 'now' ? 'draw' : ''}`}
                  pathLength={kind === 'now' ? 1 : undefined}
                  d={pathOf(l.days)}
                  strokeWidth={{ context: 1.5, picked: 2, now: 3.5 }[kind]}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              )),
          )}
          {active !== null && (
            <line
              className="stroke-faint"
              x1={x(active)}
              x2={x(active)}
              y1={PAD.top}
              y2={H - PAD.bottom}
            />
          )}
          {ends.map((e) => (
            <g key={e.key}>
              {e.kind === 'now' && (
                <circle
                  className="fill-brand stroke-surface"
                  cx={x(e.day)}
                  cy={y(e.days[e.day]!)}
                  r={6}
                  strokeWidth={2}
                />
              )}
              <text
                className={`stroke-surface ${{ now: 'fill-fg text-sm font-bold', picked: 'fill-fg font-bold', context: 'fill-muted' }[e.kind]}`}
                strokeWidth={3}
                paintOrder="stroke"
                x={x(e.day) + (e.kind === 'now' ? 12 : 7)}
                y={e.labelY + 4}
              >
                {e.label}
              </text>
            </g>
          ))}
          {rows.length > 0 && (
            <g pointerEvents="none">
              <rect
                className="fill-surface stroke-faint"
                x={tipX}
                y={PAD.top}
                width={tip.w}
                height={tip.h}
                rx={4}
              />
              <text className="fill-muted" x={tipX + 10} y={PAD.top + 18}>
                {active! + 1}일째
              </text>
              {rows.map((r, i) => (
                <g
                  key={r.key}
                  className={r.kind === 'context' ? 'fill-muted' : 'fill-fg font-bold'}
                >
                  <line
                    className={STROKE[r.kind]}
                    x1={tipX + 10}
                    x2={tipX + 22}
                    y1={PAD.top + 32 + i * 18}
                    y2={PAD.top + 32 + i * 18}
                    strokeWidth={r.kind === 'now' ? 4 : 2}
                  />
                  <text x={tipX + 28} y={PAD.top + 36 + i * 18}>
                    {r.label}
                  </text>
                  <text
                    className="tabular-nums"
                    x={tipX + tip.w - 10}
                    y={PAD.top + 36 + i * 18}
                    textAnchor="end"
                  >
                    {format(r.value)}
                  </text>
                </g>
              ))}
            </g>
          )}
        </svg>
      )}
    </div>
  )
}
