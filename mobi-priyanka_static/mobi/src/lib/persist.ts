import { DEMO_STORAGE_PREFIX } from '../demo/config'
/**
 * Demo-mode persistence: keeps the shop's data in this browser so a reload doesn't reset it.
 * Storage can be blocked (private windows, previews), so every call is guarded and the app
 * falls back to fresh sample data.
 */
const PREFIX = DEMO_STORAGE_PREFIX

export function loadSaved<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

export function saveLocal(key: string, value: unknown) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // Storage full or blocked: the session keeps working in memory.
  }
}

/** Clears all saved shop data in this browser, so the next load starts from sample data. */
export function resetSaved() {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => localStorage.removeItem(key))
  } catch {
    // Nothing saved, or storage blocked.
  }
}
