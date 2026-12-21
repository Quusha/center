/** Модель данных (ТЗ, раздел 6). Деньги целыми тенге, даты строками. */

export type Prog = 'market' | 'lgot'

export interface Plan {
  inc: number
  exp: number
  start: number
  date: string
  car: string
  price: number
  down: number
  prog: Prog
  rate: number
  term: number
  extra: number
  own: number
  created?: string
}

export type TxType = 'in' | 'out' | 'save' | 'take'

export interface Tx {
  id: string
  type: TxType
  amount: number
  cat: string
  date: string
  note: string
  at: number
  /** копилка для save и take; нет поля значит 'car' */
  fund?: string
}

export interface Pay {
  id: string
  name: string
  amount: number
  step: number
  last: string
  from: string
}

export interface Extra {
  id: string
  name: string
  amount: number
  month: string
  rep: 0 | 1 | 3
  sure: boolean
}

export interface Step {
  id: string
  done: boolean
  date: string
}

export interface Drive {
  id: string
  h: number
  who: 'i' | 's'
  date: string
  note: string
}

export interface Habit {
  id: string
  name: string
  min: string
  area: string
  days: number[]
  from: string
  at: number
}

/** id документа = дата */
export interface Mark {
  id: string
  done: Record<string, boolean>
}

export interface Body {
  height: number
  start: number
  goal: number
  date: string
  from: string
}

/** id документа = дата */
export interface Weight {
  id: string
  kg: number
  waist: number
}

export interface Move {
  id: string
  kind: string
  min: number
  date: string
}

/** id документа = понедельник недели */
export interface Review {
  id: string
  good: string
  bad: string
  next: string
}

export interface PhdProgram {
  id: string
  status: number
  note: string
}

export interface PhdProfile {
  ielts: number
  gpa: number
  pubs: number
  gre: boolean
}

export interface Settings {
  schemaVersion: number
  weekHours?: number
  digest?: boolean
  /** опорные даты PhD (ТЗ, раздел 8) */
  phdSubmit?: string
  phdDepart?: string
  /** дата последнего экспорта, для напоминания о копии */
  lastExport?: string
}

export const DEFAULT_PHD_SUBMIT = '2027-11-15'
export const DEFAULT_PHD_DEPART = '2028-08-15'
