import { useEffect, type RefObject } from 'react'

const EASE = { duration: 280, easing: 'cubic-bezier(0.2, 0, 0, 1)' }
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * 배치를 한 번에 바꾼 뒤, 칸마다 원래 자리에서 새 자리로 옮겨 보임.
 * transform·opacity 만 움직이므로 도중에 배치를 다시 계산하지 않음
 */
export function slideTiles(grid: HTMLElement, change: () => void) {
  // 끌고 있는 칸은 포인터를 따라가므로 뺌
  const tiles = ([...grid.children] as HTMLElement[]).filter((t) => !('drag' in t.dataset))
  const before = tiles.map((t) => t.getBoundingClientRect())
  tiles.forEach((t) => t.getAnimations().forEach((a) => a.cancel()))
  change()
  if (still()) return
  const after = tiles.map((t) => t.getBoundingClientRect())
  tiles.forEach((tile, i) => {
    const [a, b] = [before[i], after[i]]
    const grows = b.width > a.width * 1.5
    const shrinks = a.width > b.width * 1.5
    if (!grows && !shrinks && a.left === b.left && a.top === b.top) return
    const move = `translate(${a.left - b.left}px, ${a.top - b.top}px)`
    tile.animate(
      [
        {
          transformOrigin: '0 0',
          transform: grows ? `${move} scale(${a.width / b.width}, ${a.height / b.height})` : move,
          opacity: grows || shrinks ? 0.2 : 1,
          zIndex: grows ? 1 : 0,
        },
        { transformOrigin: '0 0', transform: 'none', opacity: 1, zIndex: grows ? 1 : 0 },
      ],
      EASE,
    )
  })
}

type Box = { id: string; left: number; top: number; right: number; bottom: number }

/**
 * data-id 가 있는 칸을 끌어서 옮김. 마우스는 바로, 터치는 길게 눌러서(스크롤과 구분),
 * 키보드는 Shift + 좌우 화살표. onMove 는 id 를 over 자리로 옮기고 화면까지 바로 반영해야 함
 */
export function useReorder(
  ref: RefObject<HTMLElement | null>,
  onMove: (id: string, over: string) => void,
) {
  useEffect(() => {
    const grid = ref.current!
    const tiles = () => [...grid.querySelectorAll<HTMLElement>(':scope > [data-id]')]
    let end: (() => void) | null = null // 누른 상태를 끝냄
    let dragging = false

    const down = (e: PointerEvent) => {
      const el = (e.target as Element)
        .closest('button[aria-expanded]')
        ?.closest<HTMLElement>('[data-id]')
      if (!el || e.button !== 0 || !e.isPrimary || end) return
      const id = el.dataset.id!
      const start = { x: e.clientX, y: e.clientY }
      let at = start
      let boxes: Box[] = []
      let grab = { x: 0, y: 0 }
      let over: string | undefined = id
      let frame = 0

      // 문서 기준 좌표라 스크롤해도 다시 잴 필요가 없음. 움직이는 중인 칸은 도착할 자리로 잼
      const measure = () => {
        const g = grid.getBoundingClientRect()
        boxes = tiles().map((t) => {
          const left = t.offsetLeft - grid.offsetLeft + g.left + scrollX
          const top = t.offsetTop - grid.offsetTop + g.top + scrollY
          return {
            id: t.dataset.id!,
            left,
            top,
            right: left + t.offsetWidth,
            bottom: top + t.offsetHeight,
          }
        })
      }
      const under = () => {
        const [x, y] = [at.x + scrollX, at.y + scrollY]
        return boxes.find((b) => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom)?.id
      }
      const follow = () => {
        const home = boxes.find((b) => b.id === id)!
        el.style.translate = `${at.x + scrollX - grab.x - home.left}px ${at.y + scrollY - grab.y - home.top}px`
      }
      const step = () => {
        // 화면 위아래 끝에 닿으면 스크롤
        if (at.y < 60) scrollBy(0, -10)
        else if (at.y > innerHeight - 60) scrollBy(0, 10)
        const now = under()
        // 옮긴 뒤 포인터 밑에 온 칸과 되바꾸기를 반복하지 않게, 다른 칸으로 들어갔을 때만 옮김
        if (now !== over) {
          over = now
          if (now && now !== id) {
            onMove(id, now)
            measure()
            over = under()
          }
        }
        follow()
        frame = requestAnimationFrame(step)
      }
      const lift = () => {
        dragging = true
        measure()
        const home = boxes.find((b) => b.id === id)!
        grab = { x: start.x + scrollX - home.left, y: start.y + scrollY - home.top }
        el.dataset.drag = ''
        step()
      }
      const timer = e.pointerType === 'mouse' ? 0 : setTimeout(lift, 300)

      const move = (ev: PointerEvent) => {
        if (ev.pointerId !== e.pointerId) return
        at = { x: ev.clientX, y: ev.clientY }
        if (dragging || Math.hypot(at.x - start.x, at.y - start.y) < 6) return
        if (timer) end?.()
        else lift()
      }
      const up = (ev: PointerEvent) => {
        if (ev.pointerId !== e.pointerId) return
        if (dragging && ev.type === 'pointerup') {
          // 놓을 때 생기는 클릭으로 칸이 펼쳐지지 않게 함
          const block = (c: Event) => c.stopPropagation()
          addEventListener('click', block, { capture: true, once: true })
          setTimeout(() => removeEventListener('click', block, true))
        }
        end?.()
      }
      end = () => {
        end = null
        clearTimeout(timer)
        cancelAnimationFrame(frame)
        removeEventListener('pointermove', move)
        removeEventListener('pointerup', up)
        removeEventListener('pointercancel', up)
        if (!dragging) return
        dragging = false
        const from = el.style.translate
        el.style.translate = ''
        delete el.dataset.drag
        if (!still())
          el.animate(
            [
              { translate: from, zIndex: 2 },
              { translate: '0 0', zIndex: 2 },
            ],
            EASE,
          )
      }
      addEventListener('pointermove', move)
      addEventListener('pointerup', up)
      addEventListener('pointercancel', up)
    }

    const key = (e: KeyboardEvent) => {
      const button = (e.target as Element).closest<HTMLElement>('button[aria-expanded]')
      const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
      if (!button || !step || !e.shiftKey || end) return
      const id = button.closest<HTMLElement>('[data-id]')!.dataset.id!
      const ids = tiles().map((t) => t.dataset.id!)
      const next = ids[ids.indexOf(id) + step]
      e.preventDefault()
      if (!next) return
      onMove(id, next)
      button.focus()
    }
    // 끄는 동안 화면이 같이 스크롤되거나 길게 누르기 메뉴가 뜨지 않게 함
    const hold = (e: Event) => dragging && e.preventDefault()

    grid.addEventListener('pointerdown', down)
    grid.addEventListener('keydown', key)
    grid.addEventListener('touchmove', hold, { passive: false })
    grid.addEventListener('contextmenu', hold)
    return () => {
      end?.()
      grid.removeEventListener('pointerdown', down)
      grid.removeEventListener('keydown', key)
      grid.removeEventListener('touchmove', hold)
      grid.removeEventListener('contextmenu', hold)
    }
  }, [ref, onMove])
}
