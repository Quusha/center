import { describe, expect, it } from 'vitest'
import { D, ds } from './dates'
import { missed, score, streak, type Marks } from './habits'
import type { Habit } from './types'

const h = (id: string, days = [0, 1, 2, 3, 4, 5, 6], from = '2027-01-01'): Habit => ({ id, name: id, min: '', area: 'Здоровье', days, from, at: 0 })
const m = (...pairs: [string, string][]): Marks => {
  const o: Marks = {}
  for (const [d, id] of pairs) o[d] = { done: { ...(o[d]?.done ?? {}), [id]: true } }
  return o
}

describe('даты', () => {
  it('после полуночи по Казахстану дата уже завтрашняя', () => {
    const t = new Date('2027-01-15T19:30:00Z') // 00:30 16 января в Алматы
    expect(ds(t)).toBe('2027-01-16')
    expect(t.toISOString().slice(0, 10)).toBe('2027-01-15')
  })
})

describe('процент', () => {
  const now = D('2027-01-10')
  it('сегодняшняя неотмеченная привычка не портит процент', () => {
    const s = score([h('a')], m(['2027-01-09', 'a']), 2, now)
    expect(s).toEqual({ a: 1, b: 1, p: 100 })
  })
  it('сегодняшняя отмеченная привычка считается', () => {
    const s = score([h('a')], m(['2027-01-10', 'a']), 2, now)
    expect(s).toEqual({ a: 1, b: 2, p: 50 })
  })
  it('дни до начала привычки не считаются', () => {
    expect(score([h('a', undefined, '2027-01-10')], {}, 7, now)).toBeNull()
  })
})

describe('серия', () => {
  it('день вне расписания не рвёт серию', () => {
    // 2027-01-04 Пн, 2027-01-06 Ср; расписание Пн и Ср
    const x = h('a', [0, 2])
    expect(streak(x, m(['2027-01-04', 'a'], ['2027-01-06', 'a']), D('2027-01-06'))).toBe(2)
  })
  it('сегодня не отмечено: серия считается со вчера', () => {
    expect(streak(h('a'), m(['2027-01-08', 'a'], ['2027-01-09', 'a']), D('2027-01-10'))).toBe(2)
  })
  it('пропуск по расписанию рвёт серию', () => {
    expect(streak(h('a'), m(['2027-01-07', 'a'], ['2027-01-09', 'a']), D('2027-01-09'))).toBe(1)
  })
})

describe('пропуски', () => {
  it('считает плановые дни подряд до сегодня', () => {
    expect(missed(h('a'), m(['2027-01-06', 'a']), D('2027-01-10'))).toBe(3)
  })
  it('отмечено сегодня: пропусков нет', () => {
    expect(missed(h('a'), m(['2027-01-10', 'a']), D('2027-01-10'))).toBe(0)
  })
})
