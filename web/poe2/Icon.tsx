import type { ReactNode } from 'react'

// 화폐의 기능만 보고 새로 그린 그림. 게임 이미지는 GGG 허가 없이 쓸 수 없어 옮기거나 따라 그리지 않음
const INK = '#22252e'

type BallProps = { cx: number; cy: number; r: number; fill: string; shade: string }

/** 오른쪽 아래에 그늘이 진 구슬 */
function Ball({ cx, cy, r, fill, shade }: BallProps) {
  const [x1, y1, x2, y2] = [cx + r * 0.94, cy - r * 0.34, cx - r * 0.87, cy + r * 0.5]
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill={fill} />
      <path
        d={`M${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}A${r * 1.3} ${r * 1.3} 0 0 0 ${x1} ${y1}z`}
        fill={shade}
        stroke="none"
      />
      <circle cx={cx} cy={cy} r={r} fill="none" />
    </>
  )
}

const ART: Record<string, ReactNode> = {
  // 디바인: 숫자를 다시 굴림 → 빛나는 해
  'Currency/CurrencyModValues': (
    <>
      <path
        d="M32.0 2.5L38.5 12.0L49.3 8.1L49.0 19.7L60.1 22.9L53.0 32.0L60.1 41.1L49.0 44.3L49.3 55.9L38.5 52.0L32.0 61.5L25.5 52.0L14.7 55.9L15.0 44.3L3.9 41.1L11.0 32.0L3.9 22.9L15.0 19.7L14.7 8.1L25.5 12.0z"
        fill="#e09a12"
      />
      <Ball cx={32} cy={32} r={16.5} fill="#ffd457" shade="#f2b32c" />
      <path d="M32 21l3 8l8 3l-8 3l-3 8l-3-8l-8-3l8-3z" fill="#fffbe8" stroke="none" />
    </>
  ),
  // 카오스: 하나를 빼고 하나를 넣음 → 소용돌이
  'Currency/CurrencyRerollRare': (
    <>
      <Ball cx={32} cy={32} r={26} fill="#7c4bd1" shade="#5b30a6" />
      {[0, 120, 240].map((r) => (
        <path
          key={r}
          transform={`rotate(${r} 32 32)`}
          d="M32 32c-6-9-1-20 11-20c4 0 7 2 9 5c-9-3-16 3-14 11c.5 3-3 6-6 4z"
          fill="#e6d8ff"
          stroke="none"
        />
      ))}
      <circle cx="32" cy="32" r="4" fill="#fff" stroke="none" />
    </>
  ),
  // 소멸: 옵션을 지움 → 부서져 흩어지는 구슬
  'Currency/CurrencyRemoveMod': (
    <>
      <path d="M35 11a24 24 0 1 0 18 27l-9-3l2-8l-9-2l2-8z" fill="#8fb4cf" />
      <path d="M52.5 40a24 24 0 0 1-42.5 7.500a28 28 0 0 0 33-11z" fill="#5f86a5" stroke="none" />
      <path d="M35 11a24 24 0 1 0 18 27l-9-3l2-8l-9-2l2-8z" fill="none" />
      <path d="M15 28q3-8 11-10" fill="none" stroke="#eef7ff" strokeWidth="4" />
      <path d="M44 14l8-2l2 8l-7 3z" fill="#c5ddee" />
      <path d="M53 27l7-1l-2 7z" fill="#c5ddee" />
      <path d="M55 5l5 1l-3 5z" fill="#c5ddee" />
    </>
  ),
  // 바알: 돌이킬 수 없이 타락시킴 → 가시 돋친 붉은 수정
  'Currency/CurrencyCorrupt': (
    <>
      <path
        d="M20 24l-16-9l9 22zM44 24l16-9l-9 22zM20 42l-13 9l18 4zM44 42l13 9l-18 4z"
        fill="#6d1220"
      />
      <path d="M32 3l15 21l-3 23l-12 14l-12-14l-3-23z" fill="#d42a3c" />
      <path d="M32 3l15 21l-3 23l-12 14l0-31z" fill="#971a2b" stroke="none" />
      <path d="M32 3l-15 21l15 7l15-7z" fill="#f4606a" stroke="none" />
      <path d="M32 3l15 21l-15 7z" fill="#d42a3c" stroke="none" />
      <path d="M32 3l15 21l-3 23l-12 14l-12-14l-3-23z" fill="none" />
    </>
  ),
  // 기회: 결과가 운에 달림 → 주사위
  'Currency/CurrencyUpgradeRandomly': (
    <>
      <path d="M32 4l25 14l-25 14l-25-14z" fill="#fffaf0" />
      <path d="M7 18l25 14v28l-25-14z" fill="#ecdcc0" />
      <path d="M57 18l-25 14v28l25-14z" fill="#cbb48e" />
      <g fill="#1f8a5b" stroke="none">
        <ellipse cx="32" cy="18" rx="6" ry="3.6" />
        <ellipse cx="14" cy="30" rx="3" ry="4.2" />
        <ellipse cx="25" cy="48" rx="3" ry="4.2" />
        <ellipse cx="19.5" cy="39" rx="3" ry="4.2" />
        <ellipse cx="39" cy="36" rx="3" ry="4.2" />
        <ellipse cx="50" cy="42" rx="3" ry="4.2" />
        <ellipse cx="50" cy="30" rx="3" ry="4.2" />
        <ellipse cx="39" cy="48" rx="3" ry="4.2" />
      </g>
    </>
  ),
  // 엑잘티드: 옵션을 하나 더함 → 한 단계씩 올라가는 수정
  'Currency/CurrencyAddModToRare': (
    <>
      <path d="M32 4l25 14v28l-25 14l-25-14v-28z" fill="#2f7fe0" />
      <path d="M32 4l25 14l-25 14l-25-14z" fill="#8cc4ff" stroke="none" />
      <path d="M57 18v28l-25 14v-28z" fill="#1c57ad" stroke="none" />
      <path d="M32 4l25 14v28l-25 14l-25-14v-28z" fill="none" />
      <path d="M32 11l15 14h-8v13h-14v-13h-8z" fill="#fff" strokeWidth="2" />
    </>
  ),
  // 확장: 옵션 자리를 넓힘 → 바깥으로 퍼지는 고리
  'Currency/CurrencyAddModToMagic': (
    <>
      {[45, 135, 225, 315].map((r) => (
        <path
          key={r}
          transform={`rotate(${r} 32 32)`}
          d="M18.5 13a23.5 23.5 0 0 1 27 0l4-6a30.5 30.5 0 0 0-35 0z"
          fill="#5fd6c4"
        />
      ))}
      <Ball cx={32} cy={32} r={15} fill="#17a08c" shade="#0e7364" />
      <path d="M23 30q2-6 8-7" fill="none" stroke="#e2fff9" strokeWidth="4" />
    </>
  ),
  // 쥬얼러: 젬에 홈을 냄 → 깎은 보석
  'Currency/CurrencyAddSkillGemSocket': (
    <>
      <path d="M17 9h30l14 17l-29 33l-29-33z" fill="#ee5c9f" />
      <path d="M17 9l5 17h-19zM42 26l5-17l14 17z" fill="#ffa9ce" stroke="none" />
      <path d="M17 9h30l-5 17h-20z" fill="#ffd9ea" stroke="none" />
      <path d="M42 26h19l-29 33z" fill="#b22f70" stroke="none" />
      <path d="M17 9h30l14 17l-29 33l-29-33z" fill="none" />
    </>
  ),
  // 제왕: 희귀 등급으로 올림 → 왕관
  'Currency/CurrencyUpgradeMagicToRare': (
    <>
      <path d="M7 17l13 12l12-20l12 20l13-12l-5 34h-40z" fill="#ffcf45" />
      <path d="M12 41h41l-1 10h-40z" fill="#dd9a1c" stroke="none" />
      <path d="M7 17l13 12l12-20l12 20l13-12l-5 34h-40z" fill="none" />
      <circle cx="32" cy="38" r="5" fill="#e5484d" />
    </>
  ),
  // 연금술: 일반 아이템을 희귀로 바꿈 → 끓는 플라스크
  'Currency/CurrencyUpgradeToRare': (
    <>
      <path d="M25 12v14a18 18 0 1 0 14 0v-14z" fill="#f3f7fa" />
      <path d="M15 40q8-5 17 0t17 0a17 17 0 0 1-34 0z" fill="#f0b429" stroke="none" />
      <path d="M25 12v14a18 18 0 1 0 14 0v-14z" fill="none" />
      <path d="M21 5h22v7h-22z" fill="#b98955" />
      <circle cx="28" cy="50" r="2.5" fill="#fff" stroke="none" />
      <circle cx="37" cy="47" r="3.5" fill="#fff" stroke="none" />
    </>
  ),
  // 진화: 마법 등급으로 바꿈 → 반짝이는 마법 구슬
  'Currency/CurrencyUpgradeToMagic': (
    <>
      <Ball cx={30} cy={34} r={24} fill="#6f8cf0" shade="#4460c4" />
      <path d="M44 4l4 11l11 4l-11 4l-4 11l-4-11l-11-4l11-4z" fill="#fff3b0" />
      <path d="M21 32l2 6l6 2l-6 2l-2 6l-2-6l-6-2l6-2z" fill="#fff" stroke="none" />
    </>
  ),
  // 거울: 아이템을 복제함 → 손거울
  'Currency/CurrencyDuplicate': (
    <>
      <path d="M27 42h10v18h-10z" fill="#a87a2e" />
      <circle cx="32" cy="25" r="21" fill="#e2b04a" />
      <circle cx="32" cy="25" r="14" fill="#cdeefa" />
      <path d="M25 28l9-9M31 32l8-8" fill="none" stroke="#fff" strokeWidth="4" />
    </>
  ),
}

// 위에 없는 품목은 종류별 그림 하나를 같이 씀. 먼저 맞는 것이 이김
const FAMILIES: [RegExp, ReactNode][] = [
  [
    /^Currency.*Essence/, // 에센스: 피어오르는 기운
    <>
      <path
        d="M34 4c3 12 19 18 19 34a21 21 0 0 1-42 0c0-9 6-13 8-21c4 2 6 5 7 9c5-6 8-13 8-22z"
        fill="#f0782c"
      />
      <path
        d="M33 29c2 6 10 9 10 18a11 11 0 0 1-22 0c0-7 5-9 7-14c2 1 3 2 3 4c1-2 2-5 2-8z"
        fill="#ffd98a"
        stroke="none"
      />
    </>,
  ],
  [
    /^Omen/, // 징조: 별이 그려진 점술 카드
    <>
      <path d="M14 11l28-6l9 46l-28 7z" fill="#4b3a86" />
      <path d="M20 16l18-4l6.5 34l-17.5 4.500z" fill="#6f59bd" stroke="none" />
      <path
        d="M31 19l3.5 8l8.5 1l-6 6l2 8.500l-7.5-4.500l-7 5.500l1.5-9l-7-5l8.5-1.500z"
        fill="#ffe08a"
        strokeWidth="1.8"
      />
    </>,
  ],
  [
    /Emotion/, // 액체 감정: 약병
    <>
      <path d="M24 14v10l-12 20q-4 14 8 15h24q12-1 8-15l-12-20v-10z" fill="#e9f4f6" />
      <path d="M17 39h30l4.5 8q2 9-7.5 10h-24q-9.5-1-7.5-10z" fill="#3aa0b8" stroke="none" />
      <path d="M24 14v10l-12 20q-4 14 8 15h24q12-1 8-15l-12-20v-10z" fill="none" />
      <path d="M22 5h20v9h-20z" fill="#b98955" />
    </>,
  ],
  [
    /^(Skill|Support|Reservation)/, // 젬: 다듬지 않은 원석
    <>
      <path d="M20 8l22-2l15 20l-9 28l-27 5l-14-25z" fill="#35b56a" />
      <path d="M20 8l22-2l-8 19l-27 9z" fill="#96e6b0" stroke="none" />
      <path d="M57 26l-9 28l-27 5l13-34z" fill="#1d7d48" stroke="none" />
      <path d="M20 8l22-2l15 20l-9 28l-27 5l-14-25z" fill="none" />
    </>,
  ],
  [
    /^(SoulCore|Thesis)/, // 영혼 핵: 빛을 품은 돌 고리
    <>
      <path d="M21 5h22l16 16v22l-16 16h-22l-16-16v-22z" fill="#a4937c" />
      <path d="M59 21v22l-16 16h-22l-6-6z" fill="#7b6b56" stroke="none" />
      <path d="M21 5h22l16 16v22l-16 16h-22l-16-16v-22z" fill="none" />
      <circle cx="32" cy="32" r="13" fill="#37d3d6" />
      <path d="M25 30q2-5 7-6" fill="none" stroke="#eaffff" strokeWidth="4" />
    </>,
  ],
  [
    /^Rune/, // 룬: 글자를 새긴 돌판
    <>
      <path d="M15 9l31-4l8 13l-3 37l-34 4l-7-13z" fill="#97a1b0" />
      <path d="M54 18l-3 37l-34 4l-7-13l33-3z" fill="#717c8d" stroke="none" />
      <path d="M15 9l31-4l8 13l-3 37l-34 4l-7-13z" fill="none" />
      <path d="M25 48v-32l14 9l-14 9M32 31l9 15" fill="none" stroke="#e8fbff" strokeWidth="5" />
    </>,
  ],
  [
    /^(Idol|Talisman|Carved)/, // 우상: 깎아 만든 나무 토템
    <>
      <path d="M18 6h28l6 14l-6 8v30h-28v-30l-6-8z" fill="#bd7f47" />
      <path d="M46 28v30h-14v-30zM18 28h28v5h-28z" fill="#8c5829" stroke="none" />
      <path d="M18 6h28l6 14l-6 8v30h-28v-30l-6-8z" fill="none" />
      <path d="M22 17h6M36 17h6M25 42h14M25 50h14" fill="none" strokeWidth="4" />
    </>,
  ],
  [
    /^Abyssal/, // 심연: 뼈
    <path
      d="M14 38l24-24a8 8 0 1 1 12-4a8 8 0 1 1-4 12l-24 24a8 8 0 1 1-12 4a8 8 0 1 1 4-12z"
      fill="#efe6d0"
    />,
  ],
  [
    /Jewel(lery)?Quality/, // 기폭제: 삐죽한 결정 묶음
    <>
      <path d="M6 30l10-6l12 24l-5 10zM58 30l-10-6l-12 24l5 10z" fill="#c67bd8" />
      <path d="M32 5l11 13l-4 41h-14l-4-41z" fill="#e3a4f0" />
      <path d="M32 5l11 13l-4 41h-7z" fill="#a24fb8" stroke="none" />
      <path d="M32 5l11 13l-4 41h-14l-4-41z" fill="none" />
    </>,
  ],
  [
    /Verisium|Reforge/, // 금속과 합금: 주괴
    <>
      <path d="M18 18h28l14 28h-56z" fill="#d9a06a" />
      <path d="M18 18h28l5 10h-38z" fill="#f6d2a8" stroke="none" />
      <path d="M46 18l14 28h-14l-7-28z" fill="#a86d3a" stroke="none" />
      <path d="M18 18h28l14 28h-56z" fill="none" />
    </>,
  ],
  [
    /Key|Fragment|Logbook/, // 입장 재료: 열쇠
    <>
      <path d="M38 27l-29 25v7h9v-6h7v-7h7l12-12z" fill="#d3a03a" />
      <circle cx="43" cy="21" r="15" fill="#f0c55c" />
      <circle cx="46" cy="18" r="5" fill="#fff" />
    </>,
  ],
]
/** 그 밖의 화폐: 무늬 없는 구슬 */
const OTHER = (
  <>
    <Ball cx={32} cy={32} r={25} fill="#b9bfca" shade="#8d95a4" />
    <path d="M17 29q2-9 11-12" fill="none" stroke="#fff" strokeWidth="4" />
  </>
)

// 등급이 있는 화폐는 식별자 끝에 숫자가 붙음. 쥬얼러만 홈 개수(하위 3, 상위 4, 완벽한 5)라 2를 뺌.
// 상위는 두 개, 완벽한은 세 개의 금빛 조각으로 표시
const GRADES: Record<number, number[]> = { 2: [25, 39], 3: [18, 32, 46] }

export function Icon({ id, className }: { id: string; className: string }) {
  const [, base, grade] = id.match(/^(.*?)([2-5]?)$/)!
  const own = ART[base]
  const art = own ?? FAMILIES.find(([kind]) => kind.test(id.split('/').pop()!))?.[1] ?? OTHER
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={`shrink-0 overflow-visible ${className}`}
      stroke={INK}
      strokeWidth="2.5"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {art}
      {own &&
        GRADES[+grade - (base.endsWith('Socket') ? 2 : 0)]?.map((x) => (
          <path key={x} d={`M${x} 47l7 8l-7 8l-7-8z`} fill="#ffc93c" />
        ))}
    </svg>
  )
}
