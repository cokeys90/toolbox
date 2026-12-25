import { useState } from 'react'
import { config } from './config'
import { Footer, Layout, Mail, Link } from './Layout'

const { site } = config

type Item = {
  id: string
  kind: string
  category: string
  name: string
  summary: string
  href: string
  action: string
  icon?: string
  cover?: string
}

// 도구·확장을 한 목록으로. 맨 앞 항목이 대표 카드(두 칸)가 되므로 순서는 release.config.json 에서 정함
const items: Item[] = [
  ...Object.entries(config.tools).map(([id, t]) => ({
    id,
    kind: '웹 도구',
    category: t.category,
    name: t.name,
    summary: t.summary,
    href: t.url || `/${id}/`,
    action: t.url ? '열기 ↗' : '열기',
    cover: t.cover && `/${id}/${t.cover}`,
  })),
  ...Object.entries(config.extensions).map(([id, e]) => ({
    id,
    kind: 'Chrome 확장',
    category: e.category,
    name: e.name,
    summary: e.summary ?? '',
    // 스토어에 공개되면 소개 페이지를 거치지 않고 바로 설치하러 감
    href: e.storeUrl || `/${id}/`,
    action: e.storeUrl ? '설치 ↗' : '보기',
    icon: `/${id}/icon.png`,
    cover: e.cover && `/${id}/${e.cover}`,
  })),
]

const ALL = '전체'
const categories = [ALL, ...new Set(items.map((i) => i.category))]

/** 대표 이미지가 카드를 채우고 글은 그 위에 얹힘. featured 는 두 칸, 두 칸 화면에서 혼자 남는 마지막 카드도 두 칸 */
function PosterCard({ item, featured }: { item: Item; featured: boolean }) {
  return (
    <Link
      href={item.href}
      className={`group relative isolate flex h-[400px] flex-col justify-end overflow-hidden rounded-3xl bg-fg text-white no-underline shadow-lg shadow-fg/15 transition-shadow duration-300 hover:shadow-2xl hover:shadow-fg/30 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-brand lg:h-[460px] ${featured ? 'sm:col-span-2' : 'sm:max-lg:last:even:col-span-2'}`}
    >
      {item.cover ? (
        <img
          src={item.cover}
          alt=""
          className="absolute inset-0 -z-10 size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
      ) : (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-0 bottom-1/3 -z-10 grid place-items-center text-8xl font-extrabold text-white/25"
        >
          {item.icon ? (
            <img src={item.icon} alt="" className="size-28 rounded-3xl" />
          ) : (
            item.name[0]
          )}
        </span>
      )}
      {/* 어떤 이미지가 와도 흰 글씨가 읽히게 글 뒤에만 어두운 막을 깖 */}
      <div className="bg-linear-to-t from-black/90 via-black/70 via-65% to-transparent px-6 pt-24 pb-6">
        <p className="m-0 text-[13px] font-semibold text-white/85">
          {item.category} · {item.kind}
        </p>
        <h2
          className={`mt-1 mb-1.5 leading-tight font-extrabold tracking-tight ${featured ? 'text-2xl sm:text-[32px]' : 'text-2xl'}`}
        >
          {item.name}
        </h2>
        <div className="flex items-end justify-between gap-4">
          <p className="m-0 line-clamp-4 max-w-[46ch] text-[15px] leading-normal text-white/85">
            {item.summary}
          </p>
          <span className="flex-none rounded-full bg-white px-4 py-1.5 text-sm font-bold text-fg">
            {item.action}
          </span>
        </div>
      </div>
    </Link>
  )
}

export default function Hub() {
  const [category, setCategory] = useState(ALL)
  const shown = category === ALL ? items : items.filter((i) => i.category === category)

  return (
    <Layout wide nav={[{ href: site.repo, label: 'GitHub' }]}>
      <h1 className="m-0 text-[30px] leading-tight font-extrabold tracking-tight sm:text-[40px]">
        {site.headline}
      </h1>
      <p className="mt-3 mb-0 text-base text-muted">{site.tagline}</p>

      <div role="group" aria-label="분류" className="mt-8 mb-6 flex flex-wrap gap-2">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={category === c}
            onClick={() => setCategory(c)}
            className="min-h-11 cursor-pointer rounded-full bg-fg/6 px-5 text-[15px] font-semibold text-muted transition-colors hover:bg-fg/12 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand aria-pressed:bg-fg aria-pressed:text-surface"
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((item, i) => (
          <PosterCard key={item.id} item={item} featured={i === 0} />
        ))}
      </div>

      <Footer>
        <span>
          소스 코드: <Link href={site.repo}>{site.repo}</Link>
        </span>
        <span>
          문의: <Mail />
        </span>
        <a href="/licenses.txt">오픈소스 고지</a>
      </Footer>
    </Layout>
  )
}
