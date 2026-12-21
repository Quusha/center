/** Форматы ru-RU. Деньги целыми тенге с ₸. */
import { D } from './dates'

export const T = (n: number): string => Math.round(n || 0).toLocaleString('ru-RU') + ' ₸'

/** Число из строки ввода: только цифры */
export const N = (s: string): number => Number(String(s).replace(/[^\d]/g, '')) || 0

/** Дробное число из строки ввода, запятая или точка */
export const FN = (s: string): number => Number(String(s).replace(',', '.').replace(/[^\d.]/g, '')) || 0

export const F = (d: Date): string => d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
export const FS = (d: Date): string => d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
export const FY = (d: Date): string =>
  d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' }).replace(' г.', '')

/** 'ГГГГ-ММ' → «март 2027» */
export const ML = (m: string): string =>
  D(m + '-01').toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' }).replace(' г.', '')

export const KG = (n: number): string => (Math.round(n * 10) / 10).toLocaleString('ru-RU') + ' кг'

export const num = (n: number): string => n.toLocaleString('ru-RU')

/** Минус для отображения */
export const minus = (s: string): string => s.replace('-', '−')

export const cap = (s: string): string => s.replace(/^./, (x) => x.toUpperCase())
