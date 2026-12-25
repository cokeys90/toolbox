import { tab } from './tab'

export function Tabs<T>(p: {
  label: string
  options: { label: string; value: T }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div role="group" aria-label={p.label} className="flex">
      {p.options.map((o) => (
        <button
          key={o.label}
          aria-pressed={o.value === p.value}
          onClick={() => p.onChange(o.value)}
          className={tab}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
