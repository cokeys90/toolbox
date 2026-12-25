// 검색에만 쓰는 줄임말. 화면에는 나오지 않음.
// 이름에 그대로 들어 있는 말(연금, 제왕, 바알, 분열, annul, alch 등)은 넣지 않아도 찾아짐.
// 확인한 곳: 인벤 "POE2 주요 용어 정리"(딥·딮·디바인·카옵·찬스·미러·ex·div),
// 디시 PoE2·PoE 갤러리 글(상카·완카·어눌), PoE 공식 포럼 약어 글(gcp).
// 나머지는 같은 규칙으로 만든 말이거나 영어 발음 그대로 적은 말
export const ALIASES: Record<string, string[]> = {
  'Currency/CurrencyModValues': ['딥', '딮', '디바인', 'div'],
  'Currency/CurrencyAddModToRare': ['엑잘', '엑', 'ex'],
  'Currency/CurrencyRerollRare': ['카옵', '카오스'],
  'Currency/CurrencyAddModToRare3': ['완엑', '퍼엑'],
  'Currency/CurrencyAddModToRare2': ['상엑'],
  'Currency/CurrencyRerollRare3': ['완카', '완카옵', '퍼카'],
  'Currency/CurrencyRerollRare2': ['상카'],
  'Currency/CurrencyRemoveMod': ['어눌', '어널'],
  'Currency/CurrencyUpgradeRandomly': ['찬스'],
  'Currency/CurrencyUpgradeToRare': ['알케미', '알케'],
  'Currency/CurrencyUpgradeMagicToRare': ['리갈'],
  'Currency/CurrencyGemQuality': ['gcp', '젬커터'],
  'Currency/CurrencyDuplicate': ['미러'],
}
