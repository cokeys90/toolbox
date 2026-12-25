import raw from '../../release.config.json'

export type Tool = {
  name: string
  summary: string
  /** 허브 분류 탭. 새 이름을 쓰면 탭이 저절로 생김 */
  category: string
  /** 바깥에 따로 배포된 도구만. 없으면 /<id>/ */
  url?: string
  /** 허브 카드 대표 이미지, site/<id>/ 기준 파일 이름 */
  cover?: string
}
export type Extension = {
  name: string
  summary?: string
  category: string
  storeUrl: string
  privacyUpdated: string
  cover?: string
}

type Config = {
  site: { title: string; headline: string; tagline: string; repo: string }
  developer: string
  contactEmail: string
  domain: string
  tools: Record<string, Tool>
  extensions: Record<string, Extension>
}

export const config: Config = raw
