const settings = { sound: true, vibration: true, reducedMotion: false }

export function getSettings(): Readonly<typeof settings> {
  return { ...settings, reducedMotion: matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false }
}

export function useSettings() {
  return getSettings()
}
