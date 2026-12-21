/** Права и PhD: сроки шагов. */
import { D, addDays, days, startOfDay } from './dates'
import type { Drive, Step } from './types'
import steps from '../content/steps.json'

export interface LicenseStep {
  id: string
  name: string
  before: number
}
export interface PhdStep {
  id: string
  name: string
  date: string
}

export const LICENSE_STEPS: LicenseStep[] = steps.license
export const SKILLS: { id: string; name: string }[] = steps.skills
export const PHD_STEPS: PhdStep[] = steps.phd
export const HI = steps.instructorHours
export const HS = steps.soloHours

export type Steps = Record<string, Pick<Step, 'done'> | undefined>

/** Срок шага прав: назад от даты покупки */
export const dueLicense = (before: number, end: Date): Date => addDays(end, -before)

export const hours = (dr: Drive[], who: Drive['who']): number => dr.filter((d) => d.who === who).reduce((s, d) => s + d.h, 0)

export const nextLicense = (st: Steps): LicenseStep | undefined => LICENSE_STEPS.find((x) => !st[x.id]?.done)
export const nextPhd = (st: Steps): PhdStep | undefined => PHD_STEPS.find((x) => !st[x.id]?.done)
export const doneCount = (list: { id: string }[], st: Steps): number => list.filter((x) => st[x.id]?.done).length

/**
 * Конфликт машины и отъезда: покупка до отъезда, а кредит заканчивается после.
 * Возвращает год окончания кредита или null.
 */
export function loanAfterDeparture(buyDate: string, term: number, depart: string): number | null {
  const e = D(buyDate)
  e.setFullYear(e.getFullYear() + term)
  return D(buyDate) < D(depart) && e > D(depart) ? e.getFullYear() : null
}

export const daysTo = (now: Date, date: string): number => days(startOfDay(now), D(date))
