import { useMemo, useState } from 'react'
import { prompts } from './promptText'
import type { Item } from './prices'
import type { Snapshot } from './store'

export function Prompts({ data, items }: { data: Snapshot; items: Item[] }) {
  const list = useMemo(() => prompts({ ...data, items }), [data, items])
  const [result, setResult] = useState<{ title: string; ok: boolean } | null>(null)
  if (!list.length) return null

  const copy = (title: string, text: string) =>
    navigator.clipboard.writeText(text).then(
      () => setResult({ title, ok: true }),
      () => setResult({ title, ok: false }),
    )

  return (
    <details className="mt-5 border-y border-line">
      <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">
        프롬프트 안내: 이득 볼 거래를 Claude에게 물어보기
      </summary>
      <p className="text-sm text-muted">
        같은 품목이 싸게도 비싸게도 거래될 때가 있어요. 하나를 복사해 크롬의 Claude에 붙여 넣으면
        그런 품목을 찾아 몇 대 몇으로 바꿀지 단계별로 알려 줘요. 시세는 1시간 평균이라 거래하기 전에
        게임 속 비율을 꼭 확인하세요.
      </p>
      <ul className="mt-3">
        {list.map(({ title, summary, text }) => (
          <li key={title} className="border-t border-line py-3 text-sm">
            <div className="flex items-center justify-between gap-x-4">
              <div className="min-w-0">
                <h3 className="font-semibold">{title}</h3>
                <p className="text-muted">{summary}</p>
              </div>
              <button
                onClick={() => copy(title, text)}
                aria-label={`${title} 프롬프트 복사`}
                className="min-h-11 shrink-0 cursor-pointer rounded-sm border border-faint px-4 font-semibold hover:border-fg focus-visible:outline-2 focus-visible:outline-brand"
              >
                {result?.ok && result.title === title ? '복사됨' : '복사'}
              </button>
            </div>
            <details>
              <summary className="min-h-11 cursor-pointer py-3 text-muted">내용 보기</summary>
              <pre
                tabIndex={0}
                className="max-h-80 overflow-auto border border-line p-3 font-sans text-xs whitespace-pre-wrap"
              >
                {text}
              </pre>
            </details>
          </li>
        ))}
      </ul>
      <p role="status" className={result && !result.ok ? 'pb-3 text-sm' : 'sr-only'}>
        {result &&
          (result.ok
            ? `${result.title} 프롬프트를 복사했어요.`
            : '복사하지 못했어요. 내용 보기를 눌러 직접 복사하세요.')}
      </p>
    </details>
  )
}
