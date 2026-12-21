/**
 * Привычки: score, streak, missed перенесены из эталона.
 * Сегодняшняя неотмеченная привычка не портит процент.
 * День вне расписания не рвёт серию.
 */
import { addDays, ds, startOfDay, wd } from './dates'
import type { Habit, Mark } from './types'

export type Marks = Record<string, Pick<Mark, 'done'> | undefined>

export const on = (h: Pick<Habit, 'days'>, d: Date): boolean => h.days.includes(wd(d))
export const did = (marks: Marks, h: Pick<Habit, 'id'>, d: Date): boolean => !!marks[ds(d)]?.done?.[h.id]
export const live = (marks: Marks, h: Habit, d: Date): boolean => h.from <= ds(d) || did(marks, h, d)

export interface Score {
  a: number
  b: number
  p: number
}

/** Процент выполнения за n дней, включая сегодня */
export function score(habits: Habit[], marks: Marks, n: number, now: Date): Score | null {
  let a = 0
  let b = 0
  const t = startOfDay(now)
  for (let i = 0; i < n; i++) {
    const d = addDays(t, -i)
    for (const h of habits) {
      if (!live(marks, h, d) || !on(h, d)) continue
      const k = did(marks, h, d)
      if (i || k) {
        b++
        if (k) a++
      }
    }
  }
  return b ? { a, b, p: Math.round((a / b) * 100) } : null
}

/** Серия: подряд выполненные дни, дни вне расписания пропускаются */
export function streak(h: Habit, marks: Marks, now: Date): number {
  let n = 0
  let d = startOfDay(now)
  if (!did(marks, h, d)) d = addDays(d, -1)
  for (let i = 0; i < 730; i++, d = addDays(d, -1)) {
    if (did(marks, h, d)) n++
    else if (on(h, d)) break
  }
  return n
}

/** Сколько плановых дней подряд пропущено до сегодня */
export function missed(h: Habit, marks: Marks, now: Date): number {
  const t = startOfDay(now)
  if (did(marks, h, t)) return 0
  let n = 0
  for (let i = 1; i < 15; i++) {
    const d = addDays(t, -i)
    if (ds(d) < h.from || did(marks, h, d)) break
    if (on(h, d)) n++
  }
  return n
}

/** Сколько привычек добавлено за последние 14 дней: больше трёх сразу держать трудно */
export const recentHabits = (habits: Habit[], now: Date): number =>
  habits.filter((h) => h.from >= ds(addDays(startOfDay(now), -13))).length
