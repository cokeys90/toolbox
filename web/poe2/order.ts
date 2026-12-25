// 대표 화폐 칸 순서. 이 브라우저에만 저장

const KEY = 'poe2:order'

/** 저장된 순서를 지금 품목에 맞춤. 없어진 것은 빼고 새로 생긴 것은 뒤에 붙임 */
export function arrange(ids: string[], saved: unknown): string[] {
  const kept = Array.isArray(saved) ? [...new Set(saved)].filter((id) => ids.includes(id)) : []
  return [...kept, ...ids.filter((id) => !kept.includes(id))]
}

/** id 를 over 가 있던 자리로 옮김 */
export function moveTo(ids: string[], id: string, over: string): string[] {
  const rest = ids.filter((x) => x !== id)
  rest.splice(ids.indexOf(over), 0, id)
  return rest
}

export function loadOrder(ids: string[]): string[] {
  try {
    return arrange(ids, JSON.parse(localStorage.getItem(KEY) ?? '[]'))
  } catch {
    return ids
  }
}

export function saveOrder(ids: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids))
  } catch {
    // 저장이 막힌 브라우저에서는 이번 방문 동안만 유지
  }
}
