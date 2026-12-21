import { describe, expect, it } from 'vitest'
import { D } from './dates'
import { attention, MAX_ATTENTION } from './attention'
import { calc } from './money'
import { emptyData } from './state'

describe('требует внимания', () => {
  it('не больше семи пунктов, срочное первым', () => {
    const d = emptyData()
    d.plan = { inc: 100000, exp: 0, start: 0, date: '2027-03-01', car: 'k5', price: 15990000, down: 20, prog: 'market', rate: 25, term: 7, extra: 500000, own: 80000, created: '2026-12-01' }
    d.habits = [{ id: 'h', name: 'Ходьба', min: '10 минут', area: 'Здоровье', days: [0, 1, 2, 3, 4, 5, 6], from: '2026-12-01', at: 0 }]
    const now = D('2027-01-10')
    const list = attention(d, calc(d, now), now)
    expect(list.length).toBeLessThanOrEqual(MAX_ATTENTION)
    expect(list[0]?.urgent).toBe(true)
  })
  it('пустые данные: подсказки следующего шага', () => {
    const d = emptyData()
    const now = D('2027-01-10')
    const list = attention(d, calc(d, now), now)
    expect(list.map((x) => x.title)).toContain('Заполните план: доход, расходы, накопления')
  })
})
