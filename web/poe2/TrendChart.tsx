import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { format, ticks, type Point } from './prices'
import { useWidth } from './useWidth'

const H = 196
const PAD = { top: 16, right: 14, bottom: 28, left: 52 }
const TIP = { w: 132, h: 46 }

const date = (h: number) =>
  new Date(h * 1000).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' })
const clock = (h: number) => `${new Date(h * 1000).getHours()}시`

export function TrendChart(p: { points: Point[]; name: string; unit: string }) {
  const { points, name, unit } = p
  const [box, width] = useWidth()
  const [active, setActive] = useState<number | null>(null)

  const known = points.filter((p): p is { hour: number; value: number } => p.value !== null)
  if (known.length < 2)
    return (
      <div ref={box} className="grid h-49 place-items-center text-sm text-muted">
        이 기간에는 거래한 기록이 부족해요.
      </div>
    )

  const t0 = points[0].hour
  const t1 = points[points.length - 1].hour
  const values = known.map((p) => p.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const yTicks = ticks(min, max)
  const y0 = yTicks[0]
  const y1 = yTicks[yTicks.length - 1]
  const x = (h: number) => PAD.left + ((h - t0) / (t1 - t0)) * (width - PAD.left - PAD.right)
  const y = (v: number) => H - PAD.bottom - ((v - y0) / (y1 - y0)) * (H - PAD.top - PAD.bottom)

  // 거래가 없던 시간에서는 선을 끊음
  let pen = 'M'
  let path = ''
  for (const p of points) {
    if (p.value === null) pen = 'M'
    else {
      path += `${pen}${x(p.hour).toFixed(1)} ${y(p.value).toFixed(1)}`
      pen = 'L'
    }
  }

  // 하루가 넘으면 자정, 아니면 6시간마다. 좁은 화면에서는 건너뛰며 표시
  const oneDay = t1 - t0 <= 86400
  const marks = points
    .map((p) => p.hour)
    .filter((h) => new Date(h * 1000).getHours() % (oneDay ? 6 : 24) === 0)
  const skip = Math.ceil(marks.length / (width < 480 ? 4 : 8))
  const xTicks = marks.filter((_, i) => i % skip === 0)
  const last = known[known.length - 1]
  const at = active === null ? null : (known[active] ?? null)

  const move = (e: PointerEvent<SVGSVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left
    const hour = t0 + ((px - PAD.left) / (width - PAD.left - PAD.right)) * (t1 - t0)
    let near = 0
    known.forEach((p, i) => {
      if (Math.abs(p.hour - hour) < Math.abs(known[near].hour - hour)) near = i
    })
    setActive(near)
  }
  const key = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (!step) return
    e.preventDefault()
    setActive((i) => Math.min(known.length - 1, Math.max(0, (i ?? known.length - 1) + step)))
  }

  const tipX = at && Math.min(width - TIP.w, Math.max(0, x(at.hour) - TIP.w / 2))
  const tipY = at && (y(at.value) - TIP.h - 14 < 0 ? y(at.value) + 14 : y(at.value) - TIP.h - 14)

  return (
    <div ref={box} className="h-49">
      {width > 0 && (
        <svg
          width={width}
          height={H}
          role="img"
          tabIndex={0}
          aria-label={`${name} 1개 값, ${unit} 기준. ${date(t0)} ${format(known[0].value)}에서 ${date(t1)} ${format(last.value)}. 가장 낮은 값 ${format(min)}, 가장 높은 값 ${format(max)}`}
          className="block touch-pan-y rounded-sm text-xs outline-offset-4 focus-visible:outline-2 focus-visible:outline-brand"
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
                x={PAD.left - 8}
                y={y(v) + 4}
                textAnchor="end"
              >
                {format(v)}
              </text>
            </g>
          ))}
          {xTicks.map((h) => (
            <text key={h} className="fill-muted" x={x(h)} y={H - 8} textAnchor="middle">
              {oneDay ? clock(h) : date(h)}
            </text>
          ))}
          <path
            className="draw fill-none stroke-brand"
            d={path}
            pathLength={1}
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <circle
            className="fill-brand stroke-surface"
            cx={x(last.hour)}
            cy={y(last.value)}
            r={5}
            strokeWidth={2}
          />
          {at && (
            <g pointerEvents="none">
              <line
                className="stroke-faint"
                x1={x(at.hour)}
                x2={x(at.hour)}
                y1={PAD.top}
                y2={H - PAD.bottom}
              />
              <circle
                className="fill-brand stroke-surface"
                cx={x(at.hour)}
                cy={y(at.value)}
                r={6}
                strokeWidth={2}
              />
              <rect
                className="fill-surface stroke-faint"
                x={tipX!}
                y={tipY!}
                width={TIP.w}
                height={TIP.h}
                rx={4}
              />
              <text className="fill-fg text-sm font-bold" x={tipX! + 10} y={tipY! + 19}>
                {format(at.value)} {unit}
              </text>
              <text className="fill-muted" x={tipX! + 10} y={tipY! + 36}>
                {date(at.hour)} {clock(at.hour)}
              </text>
            </g>
          )}
        </svg>
      )}
    </div>
  )
}
