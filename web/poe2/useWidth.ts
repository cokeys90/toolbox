import { useLayoutEffect, useRef, useState } from 'react'

/** 요소의 실제 폭. 그래프를 폭에 맞춰 그려 글자가 줄어들지 않게 함 */
export function useWidth() {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  // 화면에 나오기 전에 재야 칸이 커지는 효과 중에 그래프가 비어 보이지 않음
  useLayoutEffect(() => {
    const el = box.current!
    const measure = () => setWidth(el.clientWidth)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [box, width] as const
}
