/**
 * Даты только местные. toISOString() не использовать: после полуночи
 * по Казахстану он возвращает вчерашний день.
 */

export type DateStr = string // ГГГГ-ММ-ДД
export type MonthStr = string // ГГГГ-ММ

const p2 = (n: number) => String(n).padStart(2, '0')

/** Date → 'ГГГГ-ММ-ДД' по местному времени */
export const ds = (d: Date): DateStr => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`

/** 'ГГГГ-ММ-ДД' → полночь этого дня по местному времени */
export const D = (s: string): Date => {
  const [a, b, c] = s.split('-')
  return new Date(Number(a), Number(b) - 1, Number(c ?? 1))
}

/** Начало сегодняшнего дня */
export const startOfDay = (now: Date): Date => D(ds(now))

/** Разница в днях, округлённая (устойчива к переходу на летнее время) */
export const days = (a: Date, b: Date): number => Math.round((b.getTime() - a.getTime()) / 864e5)

export const addDays = (d: Date, n: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

/** Ключ месяца 'ГГГГ-ММ' */
export const mk = (d: Date): MonthStr => ds(d).slice(0, 7)

/** Месяц плюс n */
export const am = (m: MonthStr, n: number): MonthStr => {
  const [a, b] = m.split('-')
  return mk(new Date(Number(a), Number(b) - 1 + n, 1))
}

/** Сколько месяцев от a до b */
export const md = (a: MonthStr, b: MonthStr): number => {
  const x = a.split('-')
  const y = b.split('-')
  return (Number(y[0]) - Number(x[0])) * 12 + (Number(y[1]) - Number(x[1]))
}

/** День недели: 0 = Пн … 6 = Вс */
export const wd = (d: Date): number => (d.getDay() + 6) % 7

export const monday = (now: Date): Date => addDays(startOfDay(now), -wd(now))

export const isMonth = (v: string): boolean => /^\d{4}-(0[1-9]|1[0-2])$/.test(v)
export const isDate = (v: string): boolean => /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v)

export const daysInMonth = (d: Date): number => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
