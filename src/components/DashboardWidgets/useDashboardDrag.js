import { computed, markRaw, nextTick, reactive } from 'vue'
import { animate } from 'motion-v'
import { useDashboardStore } from '@/stores/dashboard.js'
import { useReducedMotion } from '@/composables/useReducedMotion.js'
import { DURATION, EASE } from '@/utils/motion.js'

export const PLACEHOLDER = Symbol('widget-placeholder')

// Общее состояние на модуль: палитра и колонки — разные компоненты.
const drag = reactive({
  active: false,
  source: null, // 'column' | 'palette'
  id: null,
  fromColumn: -1,
  fromIndex: -1,
  targetColumn: -1,
  targetIndex: -1,
  targetPalette: false,
  height: 0,
  startX: 0,
  startY: 0,
  x: 0,
  y: 0,
  dx: 0,
  dy: 0,
  originLeft: 0,
  originTop: 0,
  fixedStyle: null,
  cloneEl: null,
  el: null,
  reduced: false,
  announcement: '',
})

let activeStore = null
let activeReduced = null
let raf = 0
let columnRects = []
let dropAnim = null

const EDGE = 64
const SCROLL_STEP = 12
const HIT_PADDING = 24

function makeFixedStyle(rect) {
  return {
    position: 'fixed',
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    margin: 0,
    zIndex: 1000,
    pointerEvents: 'none',
    willChange: 'transform',
    boxSizing: 'border-box',
  }
}

function isInside(r, x, y) {
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom
}

function refreshColumnRects() {
  columnRects = [...document.querySelectorAll('.overview-column')].map((el) => ({
    el,
    rect: el.getBoundingClientRect(),
  }))
}

function updateTarget() {
  raf = 0
  if (!drag.active) return
  refreshColumnRects()

  const paletteEl = document.querySelector('.widget-palette')
  const overPalette = paletteEl && isInside(paletteEl.getBoundingClientRect(), drag.x, drag.y)
  drag.targetPalette = !!overPalette
  paletteEl?.classList.toggle('is-drop-target', !!overPalette)
  if (overPalette) return

  if (!columnRects.length) {
    drag.targetColumn = -1
    return
  }

  const top = Math.min(...columnRects.map((c) => c.rect.top)) - HIT_PADDING
  const bottom = Math.max(...columnRects.map((c) => c.rect.bottom)) + HIT_PADDING
  const left = columnRects[0].rect.left - HIT_PADDING
  const right = columnRects[columnRects.length - 1].rect.right + HIT_PADDING
  if (drag.x < left || drag.x > right || drag.y < top || drag.y > bottom) {
    drag.targetColumn = -1
    return
  }

  let col = columnRects.findIndex(({ rect }) => drag.x >= rect.left && drag.x <= rect.right)
  if (col === -1) {
    let best = 0
    let bestDist = Infinity
    columnRects.forEach(({ rect }, i) => {
      const dist = drag.x < rect.left
        ? rect.left - drag.x
        : drag.x > rect.right
          ? drag.x - rect.right
          : 0
      if (dist < bestDist) {
        bestDist = dist
        best = i
      }
    })
    col = best
  }
  drag.targetColumn = col

  const slots = [...columnRects[col].el.querySelectorAll('.widget-slot')]
    .filter((el) => el.dataset.widgetId !== drag.id)
  let index = slots.length
  for (let i = 0; i < slots.length; i += 1) {
    const r = slots[i].getBoundingClientRect()
    if (drag.y < r.top + r.height / 2) {
      index = i
      break
    }
  }
  drag.targetIndex = index

  const scroll = drag.y < EDGE
    ? -SCROLL_STEP
    : drag.y > window.innerHeight - EDGE
      ? SCROLL_STEP
      : 0
  if (scroll) {
    window.scrollBy(0, scroll)
    raf = requestAnimationFrame(updateTarget)
  }
}

function onPointerMove(event) {
  if (!drag.active) return
  if (event.cancelable) event.preventDefault()

  drag.x = event.clientX
  drag.y = event.clientY
  drag.dx = event.clientX - drag.startX
  drag.dy = event.clientY - drag.startY

  // Прямая запись в DOM, без реактивного re-render на каждый pointermove.
  if (drag.el) {
    drag.el.style.transform = `translate3d(${drag.dx}px, ${drag.dy}px, 0)`
  }

  if (!raf) raf = requestAnimationFrame(updateTarget)
}

function cleanupListeners() {
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
  window.removeEventListener('pointercancel', onPointerUp)
  window.removeEventListener('scroll', refreshColumnRects)
  window.removeEventListener('keydown', onDragKeydown)
  cancelAnimationFrame(raf)
  raf = 0
}

function cleanupDrag(slot) {
  if (dropAnim) {
    const anim = dropAnim
    dropAnim = null
    anim.stop()
  }
  drag.cloneEl?.remove()
  document.querySelector('.palette-card.is-drag-source')?.classList.remove('is-drag-source')
  document.querySelector('.widget-palette.is-drop-target')?.classList.remove('is-drop-target')
  if (slot) slot.style.transform = ''
  Object.assign(drag, {
    active: false,
    source: null,
    id: null,
    fromColumn: -1,
    fromIndex: -1,
    targetColumn: -1,
    targetIndex: -1,
    targetPalette: false,
    height: 0,
    startX: 0,
    startY: 0,
    x: 0,
    y: 0,
    dx: 0,
    dy: 0,
    originLeft: 0,
    originTop: 0,
    fixedStyle: null,
    cloneEl: null,
    el: null,
    reduced: false,
  })
  document.body.classList.remove('is-widget-dragging')
}

function cancelDrag() {
  if (!drag.active) return
  cleanupListeners()
  const slot = drag.source === 'column'
    ? document.querySelector(`[data-widget-id="${CSS.escape(drag.id)}"]`)
    : null
  cleanupDrag(slot)
}

function onDragKeydown(event) {
  if (event.key === 'Escape') {
    event.preventDefault()
    cancelDrag()
  }
}

function startDrag(event, id, source = 'column') {
  const store = activeStore
  if (!store) return
  if (event.button !== 0 || event.isPrimary === false || !store.editing || drag.active) return

  const el = source === 'palette'
    ? event.currentTarget.closest('.palette-card')
    : event.currentTarget.closest('.widget-slot')
  if (!el) return

  const rect = el.getBoundingClientRect()
  let fromColumn = -1
  let fromIndex = -1

  if (source === 'column') {
    fromColumn = store.columns.findIndex((col) => col.includes(id))
    if (fromColumn === -1) return
    fromIndex = store.columns[fromColumn].indexOf(id)
  }

  let cloneEl = null
  if (source === 'palette') {
    cloneEl = el.cloneNode(true)
    cloneEl.classList.add('palette-drag-clone')
    Object.assign(cloneEl.style, {
      position: 'fixed',
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      margin: '0',
      zIndex: '1000',
      pointerEvents: 'none',
      transform: 'translate3d(0, 0, 0)',
      willChange: 'transform',
    })
    document.body.appendChild(cloneEl)
    el.classList.add('is-drag-source')
  }

  Object.assign(drag, {
    active: true,
    source,
    id,
    fromColumn,
    fromIndex,
    targetColumn: source === 'column' ? fromColumn : -1,
    targetIndex: source === 'column' ? fromIndex : 0,
    targetPalette: false,
    height: rect.height,
    startX: event.clientX,
    startY: event.clientY,
    x: event.clientX,
    y: event.clientY,
    dx: 0,
    dy: 0,
    originLeft: rect.left,
    originTop: rect.top,
    fixedStyle: source === 'column' ? makeFixedStyle(rect) : null,
    cloneEl: cloneEl ? markRaw(cloneEl) : null,
    el: markRaw(source === 'column' ? el : cloneEl),
    reduced: activeReduced?.value ?? false,
    announcement: '',
  })

  if (source === 'column') {
    el.style.transform = 'translate3d(0, 0, 0)'
  }

  document.body.classList.add('is-widget-dragging')
  window.addEventListener('pointermove', onPointerMove, { passive: false })
  window.addEventListener('pointerup', onPointerUp)
  window.addEventListener('pointercancel', onPointerUp)
  window.addEventListener('scroll', refreshColumnRects, { passive: true })
  window.addEventListener('keydown', onDragKeydown)
}

async function onPointerUp(event) {
  if (!drag.active) return

  const store = activeStore
  if (!store) {
    cancelDrag()
    return
  }

  if (event.type !== 'pointercancel') {
    // Финальная позиция могла не прийти отдельным pointermove.
    drag.x = event.clientX
    drag.y = event.clientY
    updateTarget()
  }
  cleanupListeners()

  const { id, source, targetPalette, targetColumn, targetIndex, reduced } = drag
  const slot = source === 'column'
    ? document.querySelector(`[data-widget-id="${CSS.escape(id)}"]`)
    : null

  // pointercancel (звонок, уход из окна) — отмена без commit.
  if (event.type === 'pointercancel') {
    cleanupDrag(slot)
    return
  }

  // Палитра → палитра: просто отмена.
  if (targetPalette && source === 'palette') {
    cleanupDrag(slot)
    return
  }

  // Колонка → палитра: виджет удаляется, анимация не нужна.
  if (targetPalette) {
    cleanupDrag(slot)
    store.removeWidget(id)
    return
  }

  // Drop вне колонок и палитры: отмена.
  if (targetColumn < 0) {
    cleanupDrag(slot)
    return
  }

  // Дать Vue перестроить placeholder под финальную цель перед измерением.
  await nextTick()
  if (!drag.active) return

  const placeholder = document.querySelector('[data-widget-placeholder]')

  const finish = () => {
    if (source === 'palette') {
      store.addWidget(id, targetColumn, targetIndex)
    } else {
      store.moveWidget(id, targetColumn, targetIndex)
    }
    cleanupDrag(slot)
  }

  if (reduced || !placeholder || (source === 'column' && !slot)) {
    finish()
    return
  }

  const target = placeholder.getBoundingClientRect()
  const el = source === 'column' ? slot : drag.cloneEl
  if (!el) {
    finish()
    return
  }

  dropAnim = animate(
    el,
    {
      x: [drag.dx, target.left - drag.originLeft],
      y: [drag.dy, target.top - drag.originTop],
      ...(source === 'palette' ? { opacity: [1, 0] } : {}),
    },
    {
      duration: DURATION.base,
      ease: EASE.out,
      onComplete: () => {
        dropAnim = null
        finish()
      },
    }
  )
}

function onHandleKeydown(event, id) {
  const store = activeStore
  if (!store) return
  const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End']
  if (!keys.includes(event.key)) return
  if (drag.active) return
  event.preventDefault()

  const col = store.columns.findIndex((c) => c.includes(id))
  if (col === -1) return
  const idx = store.columns[col].indexOf(id)
  const last = store.columns[col].length - 1

  let toCol = col
  let toIndex = idx

  if (event.key === 'Home') {
    toIndex = 0
  } else if (event.key === 'End') {
    toIndex = last
  } else if (event.key === 'ArrowUp') {
    if (idx === 0) return
    toIndex = idx - 1
  } else if (event.key === 'ArrowDown') {
    if (idx === last) return
    toIndex = idx + 1
  } else if (event.key === 'ArrowLeft') {
    if (col === 0) return
    toCol = col - 1
    toIndex = Math.min(idx, store.columns[toCol].length)
  } else if (event.key === 'ArrowRight') {
    if (col >= 2) return
    toCol = col + 1
    toIndex = Math.min(idx, store.columns[toCol].length)
  }

  if (toCol === col && toIndex === idx) return

  const targetLen = toCol === col
    ? store.columns[col].length - 1
    : store.columns[toCol].length
  const finalIndex = Math.max(0, Math.min(toIndex, targetLen))

  store.moveWidget(id, toCol, toIndex)
  drag.announcement = `Виджет перемещён в колонку ${toCol + 1}, позиция ${finalIndex + 1}`
  nextTick(() => {
    document
      .querySelector(`.widget-slot[data-widget-id="${id}"] .widget-drag-handle`)
      ?.focus()
  })
}

export function useDashboardDrag() {
  const store = useDashboardStore()
  const reduced = useReducedMotion()
  activeStore = store
  activeReduced = reduced

  const displayColumns = computed(() => {
    const cols = store.columns.map((col) => [...col])
    if (!drag.active || drag.targetPalette) return cols
    const current = cols[drag.targetColumn]
    if (!current) return cols

    const isSameSlot =
      drag.targetColumn === drag.fromColumn &&
      drag.targetIndex === drag.fromIndex
    if (isSameSlot) return cols

    // targetIndex посчитан по списку БЕЗ dragged-виджета.
    // В полном массиве dragged всё ещё занимает слот, поэтому при вставке
    // после него индекс нужно сдвинуть на +1.
    const insertAt =
      drag.targetColumn === drag.fromColumn && drag.fromIndex < drag.targetIndex
        ? drag.targetIndex + 1
        : drag.targetIndex

    current.splice(insertAt, 0, PLACEHOLDER)
    return cols
  })

  return { drag, displayColumns, startDrag, onHandleKeydown, cancelDrag }
}
