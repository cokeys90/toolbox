// 게임 화폐 교환소의 분류. 이름은 한국 공식 거래소(poe.kakaogames.com/trade2) 표기를 따르고,
// "제련의 징표 및 피의 징표"만 길어서 줄임. 식별자 끝부분으로 가리며 먼저 맞는 것이 이김
const RULES: [RegExp, string][] = [
  [/^Currency.*Essence|^CurrencyConquerors/, '에센스'],
  [/^Rune/, '룬'],
  [/^(SoulCore|Thesis|CurrencyIncursion)/, '바알'],
  [/^Abyssal|sGaze$/, '심연의 뼈'],
  [/^ConquerorsReforge/, '징표'],
  [/Verisium|RerollRemnant/, '베리시움'],
  [/Jewel(lery)?Quality|^CurrencyBreach/, '균열'],
  [/Emotion|^CurrencyAffliction/, '환영'],
  [/Uncut/, '미가공 젬'],
  [/^Support/, '혈통 보조 젬'],
  [
    /^(Carved|Emergent|Expedition2|CurrencyArcaneFlux|CurrencySetKalguuran|CurrencyUpgradeInherent)/,
    '탐험',
  ],
  [/^(Omen|Talisman|Idol|AugmentAnoint|RitualPinnacle|CurrencyRitual)/, '의식'],
  [/^(?!Strongbox).*Key|^Mothersoul/, '조각'],
]

export function category(id: string): string {
  const leaf = id.split('/').pop()!
  return RULES.find(([rule]) => rule.test(leaf))?.[1] ?? '화폐'
}
