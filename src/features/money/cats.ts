import type { TxType } from '../../domain/types'

export const CAT = {
  out: ['Продукты', 'Кафе и еда вне дома', 'Жильё и коммуналка', 'Транспорт', 'Кредиты', 'Связь и подписки', 'Одежда', 'Здоровье', 'Семья и подарки', 'Развлечения', 'Автошкола и права', 'Другое'],
  in: ['Зарплата', 'Премия', 'Преподавание', 'Подработка', 'Другое'],
} as const satisfies Partial<Record<TxType, readonly string[]>>

export const TY: Record<TxType, string> = { out: 'Расход', in: 'Доход', save: 'Отложено на взнос', take: 'Взято из накоплений' }
export const TY_FORM: [TxType, string][] = [
  ['out', 'Расход'],
  ['in', 'Доход'],
  ['save', 'Отложил на взнос'],
  ['take', 'Взял из накоплений'],
]
