import { describe, expect, it } from 'vitest'
import { D } from './dates'
import { checkGoal, needsDoctor, nextStage, wt } from './weight'
import type { Body } from './types'

const now = D('2027-01-01')

describe('цель по весу', () => {
  it('не принимает цель с ИМТ ниже 18,5', () => {
    const r = checkGoal({ height: 180, start: 80, goal: 55, date: '' }, null, now)
    expect(r.ok).toBe(false)
  })
  it('не принимает темп быстрее 0,9 кг в неделю', () => {
    const r = checkGoal({ height: 180, start: 90, goal: 80, date: '2027-02-01' }, null, now)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.safeDate).toBe('2027-03-20') // 10 / 0,9 × 7 = 77,8 → 78 дней
  })
  it('без даты берёт спокойный темп 0,5 кг в неделю', () => {
    const r = checkGoal({ height: 180, start: 90, goal: 85, date: '' }, null, now)
    expect(r).toEqual({ ok: true, date: '2027-03-12', from: '2027-01-01' })
  })
})

describe('совет врача', () => {
  const b = (start: number, goal: number, date: string): Body => ({ height: 180, start, goal, from: '2027-01-01', date })
  it('цель больше 15% стартового веса', () => expect(needsDoctor(b(100, 84, '2028-01-01'))).toBe(true))
  it('темп выше 0,7 кг в неделю', () => expect(needsDoctor(b(100, 92, '2027-02-26'))).toBe(true))
  it('спокойный план без совета', () => expect(needsDoctor(b(100, 95, '2027-03-12'))).toBe(false))
})

describe('этапы по 5%', () => {
  const b: Body = { height: 180, start: 100, goal: 88, from: '2027-01-01', date: '2027-12-01' }
  it('первый этап', () => expect(nextStage(b, 99)).toEqual({ n: 1, total: 3, kg: 95 }))
  it('второй этап', () => expect(nextStage(b, 95)).toEqual({ n: 2, total: 3, kg: 90 }))
  it('последний этап не ниже цели', () => expect(nextStage(b, 89)).toEqual({ n: 3, total: 3, kg: 88 }))
  it('цель достигнута', () => expect(nextStage(b, 88)).toBeNull())
})

describe('темп по измерениям', () => {
  it('быстрее 1 кг в неделю на отрезке от 14 дней: статус «слишком быстро»', () => {
    const body: Body = { height: 180, start: 100, goal: 90, from: '2027-01-01', date: '2027-06-01' }
    const ws = [
      { id: '2027-01-01', kg: 100, waist: 0 },
      { id: '2027-01-15', kg: 97, waist: 0 },
    ]
    const w = wt(ws, body, D('2027-01-15'))
    expect(w?.rate).toBeCloseTo(1.5)
    expect(w?.s[0]).toBe('r')
  })
})
