import { getSettings } from './settings'

export function vibrate(event: 'hit' | 'error') {
  if (!getSettings().vibration || typeof navigator === 'undefined') return
  try { navigator.vibrate?.(event === 'hit' ? 15 : 55) }
  catch { /* Device policy may block vibration. */ }
}
