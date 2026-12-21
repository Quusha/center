/** Тема: системная, светлая или тёмная. Хранится на устройстве. */
export type Theme = 'auto' | 'light' | 'dark'
const KEY = 'center.theme'

export const getTheme = (): Theme => {
  const v = localStorage.getItem(KEY)
  return v === 'light' || v === 'dark' ? v : 'auto'
}

export function applyTheme(t: Theme = getTheme()): void {
  if (t === 'auto') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = t
}

export function setTheme(t: Theme): void {
  if (t === 'auto') localStorage.removeItem(KEY)
  else localStorage.setItem(KEY, t)
  applyTheme(t)
}
