/**
 * Схемы проверки документов. Используются при чтении из Firestore
 * (недостающие поля получают значения по умолчанию) и при импорте.
 */
import { z } from 'zod'

const str = z.string().catch('')
const int = z.number().finite().catch(0)
const meta = { createdAt: z.number().optional(), updatedAt: z.number().optional() }
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const month = z.string().regex(/^\d{4}-\d{2}$/)

export const planSchema = z.object({
  inc: int,
  exp: int,
  start: int,
  date,
  car: z.string().catch('k5'),
  price: int,
  down: int,
  prog: z.enum(['market', 'lgot']).catch('market'),
  rate: int,
  term: z.number().int().min(1).max(7).catch(7),
  extra: int,
  own: int,
  created: date.optional(),
  ...meta,
})

export const txSchema = z.object({
  type: z.enum(['in', 'out', 'save', 'take']),
  amount: z.number().finite().nonnegative(),
  cat: str,
  date,
  note: str,
  at: int,
  fund: z.string().optional(),
  ...meta,
})

export const paySchema = z.object({
  name: str,
  amount: z.number().finite().nonnegative(),
  step: int,
  last: z.union([month, z.literal('')]).catch(''),
  from: month,
  ...meta,
})

export const extraSchema = z.object({
  name: str,
  amount: z.number().finite().nonnegative(),
  month,
  rep: z.union([z.literal(0), z.literal(1), z.literal(3)]).catch(0),
  sure: z.boolean().catch(true),
  ...meta,
})

export const stepSchema = z.object({ done: z.boolean().catch(false), date: str, ...meta })

export const driveSchema = z.object({
  h: z.number().finite().positive(),
  who: z.enum(['i', 's']).catch('i'),
  date,
  note: str,
  ...meta,
})

export const habitSchema = z.object({
  name: z.string().min(1),
  min: str,
  area: z.string().catch('Здоровье'),
  days: z.array(z.number().int().min(0).max(6)).catch([0, 1, 2, 3, 4, 5, 6]),
  from: date,
  at: int,
  ...meta,
})

export const markSchema = z.object({ done: z.record(z.string(), z.boolean()).catch({}), ...meta })

export const bodySchema = z.object({
  height: z.number().finite(),
  start: z.number().finite(),
  goal: z.number().finite(),
  date,
  from: date,
  ...meta,
})

export const weightSchema = z.object({ kg: z.number().finite().positive(), waist: int, ...meta })
export const moveSchema = z.object({ kind: str, min: z.number().finite().positive(), date, ...meta })
export const reviewSchema = z.object({ good: str, bad: str, next: str, ...meta })
export const phdProgramSchema = z.object({ status: z.number().int().min(0).max(7).catch(0), note: str, ...meta })
export const phdProfileSchema = z.object({ ielts: int, gpa: int, pubs: int, gre: z.boolean().catch(false), ...meta })
export const settingsSchema = z.object({
  schemaVersion: z.number().int().catch(1),
  weekHours: z.number().optional(),
  digest: z.boolean().optional(),
  phdSubmit: date.optional(),
  phdDepart: date.optional(),
  lastExport: date.optional(),
  ...meta,
})

/** Коллекции, которые пишет и читает этап 1. Порядок важен для экрана импорта. */
export const COLLECTIONS = [
  'plan',
  'tx',
  'pays',
  'extras',
  'steps',
  'drives',
  'habits',
  'marks',
  'body',
  'weights',
  'moves',
  'reviews',
  'phd',
  'settings',
] as const
export type Col = (typeof COLLECTIONS)[number]

export const COL_NAMES: Record<Col, string> = {
  plan: 'План',
  tx: 'Операции',
  pays: 'Платежи',
  extras: 'Доходы сверх оклада',
  steps: 'Шаги',
  drives: 'Поездки',
  habits: 'Привычки',
  marks: 'Отметки привычек',
  body: 'Цель по весу',
  weights: 'Измерения веса',
  moves: 'Активность',
  reviews: 'Разборы недели',
  phd: 'PhD',
  settings: 'Настройки',
}

/** Схема документа по коллекции и id */
export function schemaFor(col: Col, id: string): z.ZodType {
  switch (col) {
    case 'plan':
      return planSchema
    case 'tx':
      return txSchema
    case 'pays':
      return paySchema
    case 'extras':
      return extraSchema
    case 'steps':
      return stepSchema
    case 'drives':
      return driveSchema
    case 'habits':
      return habitSchema
    case 'marks':
      return markSchema
    case 'body':
      return bodySchema
    case 'weights':
      return weightSchema
    case 'moves':
      return moveSchema
    case 'reviews':
      return reviewSchema
    case 'phd':
      return id === 'profile' ? phdProfileSchema : phdProgramSchema
    case 'settings':
      return settingsSchema
  }
}

/** Допустимый id документа Firestore */
export const okId = (id: string): boolean =>
  id.length > 0 && id.length <= 200 && !id.includes('/') && id !== '.' && id !== '..' && !/^__.*__$/.test(id)

/** Документы-одиночки: должны иметь конкретный id */
export const SINGLE_ID: Partial<Record<Col, string>> = { plan: 'main', body: 'main', settings: 'main' }
