import type { IntervalConfig } from '../types/interval'

const STORAGE_KEY = 'interval-app-config'

export function loadConfig(): IntervalConfig | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as IntervalConfig
    if (
      typeof parsed.sets !== 'number' ||
      typeof parsed.ratio !== 'string' ||
      typeof parsed.seconds !== 'number'
    ) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function saveConfig(config: IntervalConfig): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
}
