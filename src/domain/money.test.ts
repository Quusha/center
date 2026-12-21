/**
 * Контрольные примеры из ТЗ, раздел 7. Данные вымышленные.
 */
import { describe, expect, it } from 'vitest'
import { D } from './dates'
import { ann, calc, exAt, loan, payAt, type MoneyState } from './money'
import type { Plan } from './types'

const plan: Plan = {
  inc: 300000,
  exp: 100000,
  start: 200000,
  date: '2027-12-31',
  car: 'k5',
  price: 8000000,
  down: 20,
  prog: 'market',
  rate: 24,
  term: 5,
  extra: 400000,
  own: 70000,
  created: '2026-11-10',
}

const state: MoneyState = {
  plan,
  pays: [
    { id: 'p1', name: 'Кредит 1', amount: 60000, step: 10000, from: '2026-12', last: '' },
    { id: 'p2', name: 'Рассрочка', amount: 20000, step: 0, from: '2026-12', last: '2027-03' },
  ],
  extras: [
    { id: 'x1', name: 'Премия', amount: 150000, month: '2027-03', rep: 0, sure: true },
    { id: 'x2', name: 'Квартальная', amount: 40000, month: '2027-02', rep: 3, sure: false },
  ],
  tx: [
    { id: 't1', type: 'in', amount: 300000, cat: 'Зарплата', date: '2027-01-05', note: '', at: 1 },
    { id: 't2', type: 'out', amount: 30000, cat: 'Продукты', date: '2027-01-06', note: '', at: 2 },
    { id: 't3', type: 'out', amount: 70000, cat: 'Кредиты', date: '2027-01-07', note: '', at: 3 },
    { id: 't4', type: 'save', amount: 50000, cat: '', date: '2027-01-08', note: '', at: 4 },
  ],
}

const now = D('2027-01-15')
const r = Math.round

describe('контрольный пример: план', () => {
  const c = calc(state, now)

  it('нужно собрать 2 000 000', () => expect(r(c.need)).toBe(2000000))
  it('накоплено 250 000', () => expect(c.saved).toBe(250000))
  it('отложить в этом месяце 130 000', () => expect(r(c.put)).toBe(130000))
  it('осталось на траты 70 000 на 17 дней', () => {
    expect(r(c.can)).toBe(70000)
    expect(c.dl).toBe(17)
  })
  it('соберётся к сроку 2 540 000', () => expect(r(c.will)).toBe(2540000))
  it('взнос собран 2027-10, с возможными доходами 2027-09', () => {
    expect(c.eta).toBe('2027-10')
    expect(c.etaA).toBe('2027-09')
  })
  it('остаток после покупки −54 115', () => expect(r(c.free)).toBe(-54115))

  it('таблица по месяцам', () => {
    const rows = c.f.slice(0, 4).map((x) => [x.m, r(x.inc), r(x.py), r(x.ex), r(x.fre), r(x.c)])
    expect(rows).toEqual([
      ['2027-01', 300000, 70000, 100000, 130000, 330000],
      ['2027-02', 300000, 60000, 100000, 140000, 470000],
      ['2027-03', 450000, 50000, 100000, 300000, 770000],
      ['2027-04', 300000, 20000, 100000, 180000, 950000],
    ])
  })
})

describe('контрольный пример: кредит на 5 лет, взнос 20%', () => {
  const base = { down: 20, rate: 24, term: 5 }
  const row = (price: number, prog: 'market' | 'lgot') => {
    const l = loan({ ...base, price }, prog)
    return l.fits ? [r(l.down), r(l.body), r(l.pay), r(l.over)] : 'не проходит'
  }
  it('8 000 000 под 24%', () => expect(row(8e6, 'market')).toEqual([1600000, 6400000, 184115, 4646899]))
  it('8 000 000 льготный', () => expect(row(8e6, 'lgot')).toEqual([1600000, 6400000, 117866, 671944]))
  it('14 000 000 льготный', () => expect(row(14e6, 'lgot')).toEqual([4000000, 10000000, 184165, 1049913]))
  it('15 500 000 льготный не проходит', () => expect(row(15.5e6, 'lgot')).toBe('не проходит'))
})

describe('формулы', () => {
  it('аннуитет при нулевой ставке s / n', () => expect(ann(1200000, 0, 1)).toBe(100000))
  it('аннуитет при нулевом теле 0', () => expect(ann(0, 20, 5)).toBe(0))
  it('платёж до from и после last ноль', () => {
    const y = { amount: 50000, step: 5000, from: '2027-02', last: '2027-05' }
    expect(payAt(y, '2027-01')).toBe(0)
    expect(payAt(y, '2027-02')).toBe(50000)
    expect(payAt(y, '2027-04')).toBe(40000)
    expect(payAt(y, '2027-05')).toBe(35000)
    expect(payAt(y, '2027-06')).toBe(0)
  })
  it('платёж не уходит ниже нуля', () => {
    expect(payAt({ amount: 20000, step: 15000, from: '2027-01', last: '' }, '2027-03')).toBe(0)
  })
  it('доход раз в квартал', () => {
    const x = { amount: 10, month: '2027-02', rep: 3 as const }
    expect(['2027-01', '2027-02', '2027-03', '2027-05', '2027-08'].map((m) => exAt(x, m))).toEqual([0, 10, 0, 10, 10])
  })
  it('первый месяц плана берётся пропорционально оставшимся дням', () => {
    const c = calc({ ...state, tx: [], plan: { ...plan, created: '2027-01-16' } }, D('2027-01-16'))
    // 16 из 31 дня
    expect(r(c.f[0]!.ex)).toBe(r((100000 * 16) / 31))
  })
  it('без плана расчёт не падает', () => {
    const c = calc({ plan: null, tx: [], pays: [], extras: [] }, now)
    expect(c.hasPlan).toBe(false)
    expect(c.need).toBeGreaterThan(0)
  })
  it('операции save в другую копилку не считаются машиной', () => {
    const c = calc({ ...state, tx: [...state.tx, { id: 't5', type: 'save', amount: 999, cat: '', date: '2027-01-09', note: '', at: 5, fund: 'phd' }] }, now)
    expect(c.saved).toBe(250000)
  })
})
