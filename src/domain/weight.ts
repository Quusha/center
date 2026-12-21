/**
 * Вес: wt перенесён из эталона, плюс обязательные правила безопасности
 * (ТЗ, раздел 8). Никаких калорий, голодания и штрафов.
 */
import { D, addDays, days, ds, startOfDay } from './dates'
import type { Body, Weight } from './types'

export const MIN_BMI = 18.5
export const MAX_RATE = 0.9 // кг в неделю, быстрее план не строится
export const CALM_RATE = 0.5 // по умолчанию
export const DOCTOR_RATE = 0.7
export const DOCTOR_SHARE = 0.15
export const FAST_ACTUAL = 1 // фактический темп, при котором советуем сбавить
export const STAGE_SHARE = 0.05

export type Tone = 'g' | 'y' | 'r' | 'n'
export type StatusPair = [Tone, string]

export interface WeightView {
  a: Weight[]
  l: Weight | undefined
  cur: number
  rate: number | null
  planAt: (d: Date) => number
  old: number | null
  s: StatusPair
}

export function wt(ws: Weight[], body: Body | null, now: Date): WeightView | null {
  const today = startOfDay(now)
  const a = [...ws].sort((x, y) => x.id.localeCompare(y.id))
  const l = a.at(-1)
  if (!l && !body) return null
  const near = l ? a.filter((x) => days(D(x.id), D(l.id)) <= 10).slice(-3) : []
  const cur = l ? near.reduce((s, x) => s + x.kg, 0) / near.length : body!.start
  const w = l ? a.filter((x) => days(D(x.id), D(l.id)) <= 28) : []
  const sp = w.length && l ? days(D(w[0]!.id), D(l.id)) : 0
  const rate = sp >= 14 && l ? ((w[0]!.kg - l.kg) / sp) * 7 : null
  const planAt = (d: Date) => {
    if (!body) return cur
    const n = Math.max(1, days(D(body.from), D(body.date)))
    const k = Math.max(0, Math.min(1, days(D(body.from), d) / n))
    return body.start - (body.start - body.goal) * k
  }
  const old = l ? days(D(l.id), today) : null
  let s: StatusPair = ['n', 'цель не задана']
  if (body)
    s =
      cur <= body.goal
        ? ['g', 'цель достигнута, держим']
        : rate !== null && rate > FAST_ACTUAL
          ? ['r', 'слишком быстро']
          : old === null
            ? ['n', 'нет измерений']
            : old > 10
              ? ['y', 'давно не взвешивались']
              : cur <= planAt(D(l!.id)) + 0.7
                ? ['g', 'по графику']
                : ['y', 'отстаёт от графика']
  return { a, l, cur, rate, planAt, old, s }
}

export const minHealthy = (heightCm: number): number => MIN_BMI * (heightCm / 100) ** 2

export type GoalCheck =
  | { ok: true; date: string; from: string }
  | { ok: false; message: string; safeDate?: string; calmDate?: string }

/**
 * Проверка цели: ИМТ не ниже 18,5, темп не быстрее 0,9 кг в неделю.
 * Без даты план берёт спокойный темп 0,5 кг в неделю.
 */
export function checkGoal(
  input: { height: number; start: number; goal: number; date: string },
  prev: Body | null,
  now: Date,
): GoalCheck {
  const { height: h, start: a, goal: g } = input
  if (h < 120 || h > 230 || a < 35 || a > 350 || !g)
    return { ok: false, message: 'Проверьте числа: рост в сантиметрах, вес в килограммах.' }
  if (g >= a) return { ok: false, message: 'Цель должна быть меньше стартового веса.' }
  const low = minHealthy(h)
  if (g < low)
    return {
      ok: false,
      message: `Для роста ${h} см это ниже здорового диапазона. Выберите цель не меньше ${Math.ceil(low).toLocaleString('ru-RU')} кг.`,
    }
  const from = prev && prev.start === a ? prev.from : ds(startOfDay(now))
  const f0 = D(from)
  const need = Math.ceil(((a - g) / MAX_RATE) * 7)
  const calm = ds(addDays(f0, Math.ceil(((a - g) / CALM_RATE) * 7)))
  const date = input.date || calm
  if (days(f0, D(date)) < need)
    return { ok: false, message: 'Слишком быстро.', safeDate: ds(addDays(f0, need)), calmDate: calm }
  return { ok: true, date, from }
}

/** Плановый темп, кг в неделю */
export const plannedRate = (b: Body): number => (b.start - b.goal) / (Math.max(1, days(D(b.from), D(b.date))) / 7)

/** Совет согласовать план с врачом: цель больше 15% стартового веса или темп выше 0,7 кг в неделю */
export const needsDoctor = (b: Body): boolean =>
  (b.start - b.goal) / b.start > DOCTOR_SHARE || plannedRate(b) > DOCTOR_RATE

/** Ближайший этап: шаги по 5% от стартового веса */
export function nextStage(b: Body, cur: number): { n: number; total: number; kg: number } | null {
  const step = b.start * STAGE_SHARE
  const total = Math.ceil((b.start - b.goal) / step - 1e-9)
  for (let n = 1; n <= total; n++) {
    const kg = Math.max(b.goal, b.start - step * n)
    if (cur > kg) return { n, total, kg }
  }
  return null
}
