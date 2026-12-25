# Toolbox

toolbox.cokeys90.dev 전체를 관리하는 저장소. 공개 저장소다.
예전 이름은 ToolHub(util.cokeys90.dev)다. Firebase 프로젝트 ID `util-cokeys90-dev` 와 GitHub Secret 이름은 옛 이름 그대로 쓴다 (프로젝트 ID는 바꿀 수 없음). 옛 주소는 스토어에 등록된 방침·도움말 링크 때문에 새 주소로 넘기며 계속 살려 둔다.
웹 도구와 Chrome 확장 프로그램이 모두 이 도메인의 `/<id>/` 경로 아래에 놓이고, `/` 는 그 목록을 보여 주는 허브다.
확장 프로그램 전용 저장소가 아니다. 구조나 문구를 확장 기준으로만 짜지 말 것.

## 구조

```
web/                     React 페이지 (Vite 멀티 페이지 + Tailwind + TypeScript)
  index.html, main.tsx   허브 진입점 → /
  <id>/                  웹 도구 또는 확장 소개 → /<id>/   (index.html·main.tsx 진입점, Page.tsx 페이지 내용)
  src/
    Hub.tsx              허브 화면 (카드는 release.config.json 에서)
    mount.tsx            진입점(main.tsx)에서만 부르는 mount(). 사전 렌더링된 HTML이 있으면 hydrate
    prerender.tsx        빌드 때 페이지를 HTML로 그림 (Hub + web/*/Page.tsx 자동)
    Layout.tsx           상단 바·본문 틀·푸터
    ExtensionPage.tsx    확장 소개 공통 틀 (아이콘·설치 버튼) + Card·Features·H2·Shot
    config.ts            release.config.json 타입
    styles.css           Tailwind. 색은 tokens.css 를 @theme inline 으로 연결만
site/                    정적 파일 (빌드 때 그대로 복사 후 자리표시자 채움)
  404.html, favicon.png
  assets/tokens.css      색·글꼴 토큰 (정적·React 페이지 공용, 색은 여기서만 고침). 다크 모드는 두지 않음
  assets/site.css        정적 페이지 전용 스타일
  assets/fonts.css       Pretendard 웹 글꼴 (fonts/ 조각 파일, 정적·React 공용)
  <id>/                  cover.svg(허브 대표 이미지), 확장은 privacy.html, support.html, icon.png, screenshot-*.png
vite.config.ts           web/*/index.html 자동 진입점, publicDir = site/
```

- 빌드 흐름: `vite build` 가 `dist/site/` 를 비우고 `web/` 페이지를 빌드하며 `site/` 를 복사 → `prerender.mjs` 가 React 페이지를 HTML로 미리 그려 `<div id="root">` 에 넣음 → `build-site.mjs` 가 `site/` 의 HTML·CSS 자리표시자를 채워 덮어씀
- 새 React 페이지: `web/<id>/index.html` + `main.tsx`(mount만) + `Page.tsx`(컴포넌트)를 만들면 진입점에 자동으로 들어간다. 진입점과 컴포넌트를 한 파일에 섞지 않는다 (Fast Refresh, ESLint `react-refresh` 규칙). 확장은 `npm run new:ext` 가 `kit/templates/web/` 로 만들어 준다
- 웹 도구는 `web/<id>/` 에 만든다. `tools/<id>/` 는 `web/` 과 다른 기술 스택이 꼭 필요한 도구만 쓴다 (따로 빌드해 `dist/site/<id>/` 에 넣고, `vite build` 뒤에 돌린다)
- `extensions/<id>/` — Chrome 확장 소스, `store/<id>/` — 스토어 등록 자료
- `release.config.json` — 허브 카드 목록(`tools`, `extensions`)과 공통 정보
- 도구 id와 확장 id는 같은 경로 공간을 쓴다. 겹치면 안 되고, 정한 뒤에는 바꾸지 않는다

## 절대 규칙

- 시크릿 파일 (절대 커밋 금지): `.env*`, Firebase 서비스 계정 키 (`*-firebase-adminsdk-*.json`). 읽지도 말 것
- 서비스 계정 키는 GitHub Secrets `FIREBASE_SERVICE_ACCOUNT_UTIL_COKEYS90_DEV` 에만 둔다
- 확장 프로그램에 AI·원격 코드·외부 서버 호출을 넣지 않는다 (스토어 정책, 개인정보처리방침과 어긋남)
- Node는 `.nvmrc` 의 26 (`nvm use`). 낮은 버전의 npm은 `min-release-age` 를 모르고 지나치므로 `engine-strict` 로 설치를 막는다
- npm 의존성: `.npmrc` 의 `min-release-age=7` 로 공개 7일 안 된 버전은 설치하지 않는다 (공급망 공격 대비). 끄지 말 것. 급한 보안 패치만 `--min-release-age=0` 으로 한 번
- 확장 동작(저장하는 데이터, 통신하는 곳, 권한)을 바꾸면 `site/<id>/privacy.html` 과 `store/<id>/listing.md` 도 같이 고친다

## 명령어

- `npm run dev` — 개발 서버 (`web/` React 페이지 + `site/` 정적 파일)
- `npm run check` — JS 문법 + manifest 규칙 + `tsc -p web` + `eslint .` + `prettier --check .`
- `npm test` — `kit/`·`web/` 의 `*.test.mjs` (`node --test`)
- `npm run verify` — check + test + `build:strict` + `verify-dist.mjs`(필수 페이지·자리표시자·CSP 위반·깨진 참조). push 전과 CI에서 이것 하나로 판정
- 린트·포맷: ESLint(flat config, `web/`·`kit/`·`vite.config.ts` 대상) + Prettier. 커밋 때 lint-staged가 `eslint --fix`·`prettier --write` 실행
- TypeScript는 6.0에 둔다. 7(네이티브)은 typescript-eslint가 아직 지원하지 않음 (peer `<6.1`)
- `npm run build` — `vite build`(web/ + site/ 복사) 후 `build-site.mjs`가 정적 페이지 자리표시자를 채움 → `dist/site/`. `--strict` 는 예시 값이 남아 있으면 실패 (live 배포에서 사용)
- `npm run pack:ext <id> [--bump patch|minor|major]` — 스토어 업로드 zip
- `npm run new:ext <id> "<이름>"` — 새 확장

## 검사 단계 (main push = 바로 운영 배포)

| 단계    | 무엇                                                                                                  | 어디                                                |
| ------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| 커밋    | 바뀐 파일만 `eslint --fix` + `prettier`                                                               | `.husky/pre-commit` (lint-staged)                   |
| push 전 | `npm run verify`                                                                                      | `.husky/pre-push`                                   |
| CI      | `npm ci` → `npm audit`(높음·심각이면 중단) → `npm run verify` 통과해야 배포 (PR 미리보기도 같은 기준) | `.github/workflows/`                                |
| 배포 후 | 운영 주소 주요 페이지 200 + 이번 빌드 JS가 반영됐는지                                                 | `kit/scripts/smoke-live.mjs` (live 워크플로 마지막) |

- 훅을 `--no-verify` 로 건너뛰지 않는다. 실패하면 원인을 고친다
- 새 페이지 종류나 CSP에 걸릴 만한 것을 넣으면 `verify-dist.mjs` 점검 항목도 같이 늘린다
- 단위 테스트 프레임워크는 아직 없음. 인터랙션 로직(필터·검색 등)이 생기면 그 함수만 `node --test` 로 테스트하고 `verify` 에 넣는다. 화면 동작이 복잡해지면 Playwright 콘솔 에러 점검을 검토

## 사이트

- 허브와 확장 소개 페이지는 React(`web/`), 개인정보처리방침·지원·404는 정적 HTML(`site/`). 방침·지원은 스토어 심사·법적 문서라 JS 없이 읽혀야 하므로 React로 옮기지 않는다
- React 페이지는 사전 렌더링된다(JS 오기 전 빈 화면 방지). 그래서 컴포넌트 렌더 중에 `window`·`document`·`localStorage`·현재 시각·난수를 쓰지 않는다. 필요하면 `useEffect` 안에서. 어기면 빌드가 깨지거나 hydrate 불일치가 난다
- 허브 문구: `release.config.json` 의 `site.headline`(3초 안에 읽히는 핵심 한 줄)과 `site.tagline`(이야기).
- 확장 카드는 `storeUrl` 이 있으면 스토어로 바로 간다. 소개 페이지(`/<id>/`)는 확장의 `homepage_url` 과 스토어 홈페이지 주소로 쓰이므로 남겨 둔다
- 허브 카드: 순서는 `release.config.json` 순서(도구 → 확장)이고 맨 앞이 두 칸짜리 대표 카드. 분류 탭은 각 항목의 `category` 에서 저절로 생긴다
- 대표 이미지(`cover`, `site/<id>/`): 1200×900. 카드 비율에 따라 양옆이 잘리므로 주인공은 가운데 위쪽(가로 300~900, 세로 100~520)에 둔다. 글자는 넣지 않는다(제목은 HTML이 얹음). 그 도구가 다루는 물건이 여러 개 깔려 있고 찾은 것만 빛나는 그림으로 통일하고, 게임·서비스의 공식 이미지나 로고는 쓰지 않는다
- 공용 디자인은 허브와 분류 화면까지다. 도구 화면은 게임·플랫폼 분위기에 맞춰 따로 꾸며도 된다. 그때는 그 페이지 CSS에서 토큰 변수(`--bg`, `--brand` 등)만 덮어쓰고 상단 바는 공용을 쓴다
- 공유 미리보기(OG 태그)는 `vite.config.ts` 가 `<title>`·description 으로 넣는다. 이미지는 `site/og.png` 하나를 같이 쓴다
- SPA 라우터를 쓰지 않는다. 페이지마다 `web/<id>/index.html` 진입점 (도구·확장이 같은 `/<id>/` 경로 공간을 쓰므로)
- 색·글꼴 값은 `site/assets/tokens.css` 하나에만 둔다. 새 색은 거기에 변수를 만들고 `styles.css` 의 `@theme inline` 에 이름을 붙인다
- CSP가 `'self'` 만 허용 (예외: `connect-src` 에 PoE2 시세용 `firestore.googleapis.com`) → 인라인 `<script>`, HTML `style=""` 속성, 외부 폰트·CDN 금지 (React `style={{}}` 도 쓰지 말고 Tailwind 클래스로)
- 배포물에 들어가는 오픈소스를 추가·교체하면 `site/licenses.txt` 에 저작권 문구를 넣는다
- 다른 사이트로 가는 링크는 항상 새 창으로 연다. React는 `Layout.tsx` 의 `Link`, 정적 HTML은 `target="_blank" rel="noopener"`. 빠지면 `verify-dist.mjs` 가 잡는다
- 링크는 절대 경로 (`/assets/site.css`, `/<id>/privacy.html`)
- 정적 페이지의 `{{PLACEHOLDER}}` 는 `kit/scripts/build-site.mjs` 가, React 페이지는 `release.config.json` 을 직접 import 해서 쓴다
- 캐시: `/assets/*-*.(js|css)` (Vite 해시 파일)는 1년 `immutable`. 그래서 `site/assets/` 의 해시 없는 파일 이름에 `-` 를 넣지 않는다 (바꿔도 1년 동안 옛 파일이 쓰임)
- 캐시: Firebase headers는 요청 경로로 매칭한다. `**/*.html` 만으로는 `/`, `/<id>/` 요청에 안 걸리므로 `firebase.json` 에 디렉터리 경로 규칙을 따로 둔다

## PoE2 도구 (`web/poe2/`)

- 기능: 스팀 접속자 수, 화폐 시세 검색, 대표 화폐 추이, 가장 싼 교환 경로 추천(아직 없음). 기존 poe2-search 저장소와 poe2.cokeys90.dev는 참고하지 않는다
- 파일: `prices.ts`(계산, 테스트 있음), `store.ts`(Firestore REST 읽기, 브라우저에 10분 저장), `TrendChart.tsx`·`SeasonCompare.tsx`(SVG 그래프), `poe2.css`(색 토큰)
- 디자인: 상자 없이 숫자와 선만(Tremor 배치 참고, 코드는 가져오지 않음). 대표 화폐 칸을 누르면 제자리에서 2×2로 커지고 나머지가 밀려난다(`slideTiles`: 배치를 한 번에 바꾸고 transform·opacity 로만 움직임. View Transitions는 크기를 매 프레임 다시 계산해 버벅거려 쓰지 않음). 처음에는 디바인이 펼쳐져 있어 3초 안에 읽힌다. 등락은 전일이 아니라 24시간 전과 비교하고 차이(엑잘)와 %를 같이 쓴다. 상승 초록, 하락 파랑. 강조색(`--brand`)은 이번 시즌 선과 링크에만 쓰고, 비교 시즌은 검정, 나머지 시즌은 회색
- 칸 순서는 끌어서 바꾸고 `localStorage` `poe2:order` 에만 저장한다(`order.ts`, `slide.ts`). 펼친 칸(`open`)과 순서(`order`)는 따로 관리해 펼쳐도 순서가 바뀌지 않는다
- 많이 움직인 화폐(`prices.ts` 의 `movers`): 수집할 때 24시간 전 묶음을 하나 더 받아 `market.before` 에 같은 시장의 그때 거래량을 넣는다. 거래가 적으면 값이 몇 배씩 튀므로 지금과 24시간 전 모두 1시간에 100디바인어치, 20개 이상 거래된 품목만 보여 준다
- 화폐 아이콘은 `Icon.tsx` 에 직접 그린 SVG만 쓴다. 게임 이미지는 GGG 약관상 서면 승인 없이 복제·변형할 수 없어, 필터를 씌우거나 따라 그린 것도 넣지 않는다
- 가격 기준은 엑잘·카오스 둘. 카오스 값은 환산하지 않고 실제 카오스 시장 값(`trend.chaos`, `history.json` 의 `chaos`)을 쓴다. 환산하면 목록 값과 몇 %씩 어긋난다. 추이에 넣는 값을 바꾸면 `poe2-collect.yml` 을 시즌 시작 시각(`from`)으로 한 번 실행해 다시 채운다
- 단어 앞 글자를 이어 쓴 말(빛징, 완쥬)은 `prices.ts` 의 `search` 가 저절로 찾는다. 규칙으로 안 되는 말만 `aliases.ts` 에 넣는다
- 검색 줄임말은 `aliases.ts` 에만 넣고 화면에는 보이지 않는다. 이름에 이미 들어 있는 말은 넣지 않는다
- 분류 태그는 `category.ts` 가 식별자로 가린다. 이름은 한국 공식 거래소(`poe.kakaogames.com/api/trade2/data/static`) 분류를 따른다. 새 시즌에 품목이 늘면 그 목록과 비교해 규칙을 고친다
- 목록 정렬은 머리글을 누를 때마다 큰 순서 → 작은 순서 → 원래 순서(거래액)
- 프롬프트 안내(`promptText.ts` 글, `Prompts.tsx` 화면): 같은 품목이 거래 화폐에 따라 값이 다른 경우(1디바인=300엑잘인데 180엑잘에도 살 수 있음)를 찾게 한다. 되팔기·싸게 사기·비싸게 팔기 셋에, 같은 화폐 안에서 매수·매도 주문 사이가 벌어진 품목에 끼어드는 것(1:51과 1:88 사이에서 52에 사서 87에 팔기)을 더해 넷. 뒤엣것은 `market.ranges`(1시간 최저·최고 비율)로 고른다. API에 지금 걸린 주문은 없어 게임 화면 값을 물어보게 한다. 복사할 때 시장별 시세를 함께 넣고, 거래가 적은 시장은 우연한 값이 많아 뺀다
- 같은 화폐도 엑잘티드·디바인·카오스 시장마다 값이 다르다(10% 넘게 차이 나기도 함). 하나로 합치지 말고 시장별 실제 비율을 보여 준다. 추이는 엑잘티드 시장 값
- 자동 실행: GitHub 예약(schedule)은 몇 시간씩 빠져서 믿지 않는다(2026-12-25 확인). `poe2-collect.yml` 이 수집을 마치면 환경 `poe2-wait` 의 대기 타이머 20분 뒤 스스로 다시 실행하고, 예약은 끊겼을 때 다시 시작하는 용도다. 대기 타이머를 지우면 이어지지 않는다
- 흐름: GitHub 작업(`poe2-collect.yml`, 20분마다) → `kit/poe2/collect.mjs` → Firestore → 화면은 Firestore만 읽는다. 브라우저에서 GGG·스팀을 직접 부르지 않는다 (CORS 불가, 호출 수도 늘어남)
- 시세 출처는 GGG 공식 Currency Exchange API(1시간 묶음, 진행 중인 시간은 없음). 화면에 기준 시각과 "GGG와 무관한 제품" 문구를 반드시 표시한다
- 저장 위치: `poe2/current`(최신 시세 `market`, 접속자, 수집 상태 `state`), `poe2/current/seasons/<시즌>`(추이 `trend`). `market`·`trend`·`state` 는 JSON 문자열이라 읽기 1번으로 끝난다. 형식은 `digest.mjs` 의 `buildMarket`·`emptyTrend`
- 시즌: 처음 보는 정식 리그의 거래 시장이 100개를 넘으면 새 시즌 문서를 시작하고 이전 시즌은 그대로 둔다. 리그 이름이 같은데 경제만 초기화되면 `SEASON_SPLITS` 에 시각을 넣는다
- 규칙은 `firestore.rules` 가 원본이지만 자동 배포되지 않는다. 고치면 Firebase 콘솔에 직접 게시한다
- 시험: `npm test`, 키 없이 실제 데이터로 돌리기 `node kit/poe2/collect.mjs --dry <저장소 밖 폴더> --from 2026-12-12T00:00Z`
- GitHub는 60일간 활동이 없는 저장소의 예약 작업을 끈다. 다시 켜면 밀린 시간을 이어서 채운다
- 지난 시즌 비교는 `site/poe2/history.json`(Firestore 아님). 새 시즌이 시작되면 `kit/poe2/history.mjs` 의 `SEASONS` 에 한 줄 추가하고 `node kit/poe2/history.mjs` 를 한 번 실행한다(약 3분)
- 저장 키(localStorage)에는 `poe2:` 접두어를 붙인다

## 확장 프로그램 (`extensions/<id>/`)

- MV3, 빌드 없이 그대로 로드
- `subs-organizer`: YouTube 내부 엔드포인트와 화면 버튼을 쓰므로 YouTube 화면이 바뀌면 깨질 수 있다. 셀렉터는 `inject.js` 의 `ytPage` 에 모여 있다
- 실행 상태 쓰기는 반드시 `background.js` 의 `mutateRun` 을 거친다 (동시 쓰기 덮어쓰기 방지)

## 할 일 관리

- 할 일은 루트 `TODO.md` 하나에 모은다. 공개 저장소에 커밋되므로 비밀값·개인 메모는 넣지 않는다
- 구역은 "지금 할 일 / 기다리는 일 / 미뤄둔 일" 셋, 항목 앞에 `[범위]` (저장소·site·확장 id·도구 id)
- "할 일 뭐 있지" 류 질문: `TODO.md` 세 구역을 범위별로 요약하고, 기다리는 일은 지금 확인할 방법을 같이 알려 준다. 코드의 `shortcut:` 주석도 찾아서 덧붙인다
- 작업 중 미루거나 외부를 기다려야 하는 일이 생기면 `TODO.md` 에 넣자고 제안한다. 끝난 항목은 지운다

## 코드 스타일

- Prettier (`.prettierrc.json`), 커밋 시 lint-staged가 자동 적용
- 주석·문구는 한국어
