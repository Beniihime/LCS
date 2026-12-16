import { nextTick } from 'vue'
import { ENABLE_VIEW_TRANSITIONS } from '@/config/features'

let activeRootFades = 0

const supportsViewTransition = () =>
  typeof document !== 'undefined' && typeof document.startViewTransition === 'function'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export async function withViewTransition(update, { rootFade = false } = {}) {
  if (!ENABLE_VIEW_TRANSITIONS || !supportsViewTransition() || prefersReducedMotion()) {
    return update()
  }

  const html = document.documentElement
  if (rootFade) {
    activeRootFades += 1
    html.classList.add('vt-root-fade')
  }

  let result
  let failure
  let transition

  try {
    transition = document.startViewTransition(async () => {
      try {
        result = await update()
        await nextTick()
      } catch (error) {
        failure = error
        throw error
      }
    })
  } catch (error) {
    if (rootFade) {
      activeRootFades -= 1
      if (activeRootFades <= 0) html.classList.remove('vt-root-fade')
    }
    return update()
  }

  try {
    await transition.finished
  } catch {
    // Переход мог быть пропущен/прерван новым — навигация при этом валидна.
  } finally {
    if (rootFade) {
      activeRootFades -= 1
      if (activeRootFades <= 0) html.classList.remove('vt-root-fade')
    }
  }

  if (failure) throw failure
  return result
}
