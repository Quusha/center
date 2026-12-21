/** Все данные владельца в одном срезе: вход для расчётов экранов. */
import type {
  Body,
  Drive,
  Extra,
  Habit,
  Mark,
  Move,
  Pay,
  PhdProfile,
  PhdProgram,
  Plan,
  Review,
  Settings,
  Step,
  Tx,
  Weight,
} from './types'

export interface AppData {
  plan: Plan | null
  tx: Tx[]
  pays: Pay[]
  extras: Extra[]
  steps: Record<string, Step>
  drives: Drive[]
  habits: Habit[]
  marks: Record<string, Mark>
  body: Body | null
  weights: Weight[]
  moves: Move[]
  reviews: Record<string, Review>
  phd: Record<string, PhdProgram>
  profile: PhdProfile | null
  settings: Settings | null
}

export const emptyData = (): AppData => ({
  plan: null,
  tx: [],
  pays: [],
  extras: [],
  steps: {},
  drives: [],
  habits: [],
  marks: {},
  body: null,
  weights: [],
  moves: [],
  reviews: {},
  phd: {},
  profile: null,
  settings: null,
})
