/** Импорт на вымышленных данных. Личный файл владельца в тестах не используется. */
import { describe, expect, it } from 'vitest'
import { parseBackup } from './io'

const sample = {
  schema: 1,
  exportedAt: '2027-01-01',
  collections: {
    plan: { main: { inc: 1, exp: 2, start: 3, date: '2027-12-31', car: 'k5', price: 9000000, down: 20, prog: 'market', rate: 20, term: 5, extra: 100, own: 10, created: '2027-01-01' } },
    pays: { a1: { name: 'Тест', amount: 100, step: 10, from: '2027-01', last: '' } },
    extras: { b1: { name: 'Бонус', amount: 50, month: '2027-02', rep: 0, sure: true } },
    tx: { t1: { type: 'out', amount: 10, cat: 'Продукты', date: '2027-01-02', note: '', at: 1 }, bad: { type: 'gift', amount: 1 } },
    body: { other: { height: 170, start: 80, goal: 70, from: '2027-01-01', date: '2027-12-01' } },
    marks: {},
    funds: { x: { name: 'будущее' } },
  },
}

describe('импорт', () => {
  it('считает записи по коллекциям и отбрасывает неверные', () => {
    const r = parseBackup(JSON.stringify(sample))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    const c = Object.fromEntries(r.value.counts.map((x) => [x.col, [x.ok, x.bad]]))
    expect(c).toEqual({ plan: [1, 0], tx: [1, 1], pays: [1, 0], extras: [1, 0], body: [0, 1] })
    expect(r.value.total).toBe(4)
    expect(r.value.unknown).toEqual(['funds'])
  })
  it('id сохраняются: повторный импорт перезапишет те же документы', () => {
    const r = parseBackup(JSON.stringify(sample))
    if (!r.ok) throw new Error()
    expect(Object.keys(r.value.docs.pays ?? {})).toEqual(['a1'])
  })
  it('чужой формат отклоняется', () => {
    expect(parseBackup('{"schema":2}').ok).toBe(false)
    expect(parseBackup('не json').ok).toBe(false)
  })
})
