/** Маршруты на хэше: #/today. GitHub Pages не умеет переписывать адреса. */
import { useEffect, useState } from 'react'
import type { RouteId } from '../domain/attention'

export type { RouteId }

export interface Group {
  id: string
  name: string
  routes: { id: RouteId; name: string }[]
}

/** Пять пунктов нижней панели: Сегодня, Деньги, Цели, Здоровье, Ещё */
export const GROUPS: Group[] = [
  { id: 'today', name: 'Сегодня', routes: [{ id: 'today', name: 'Сегодня' }] },
  { id: 'money', name: 'Деньги', routes: [{ id: 'money', name: 'Бюджет' }, { id: 'ops', name: 'Операции' }] },
  { id: 'goals', name: 'Цели', routes: [{ id: 'car', name: 'Машина' }, { id: 'license', name: 'Права' }, { id: 'phd', name: 'PhD' }] },
  { id: 'health', name: 'Здоровье', routes: [{ id: 'weight', name: 'Вес' }, { id: 'habits', name: 'Дисциплина' }] },
  { id: 'more', name: 'Ещё', routes: [{ id: 'more', name: 'Данные и настройки' }] },
]

const ALL = GROUPS.flatMap((g) => g.routes.map((r) => r.id))
/** Старые адреса эталона */
const LEGACY: Record<string, RouteId> = { discipline: 'habits', budget: 'money', 'car-loan': 'car' }

export const href = (r: RouteId): string => '#/' + r

export function parseHash(h: string): RouteId {
  const k = h.replace(/^#\/?/, '')
  if ((ALL as string[]).includes(k)) return k as RouteId
  return LEGACY[k] ?? 'today'
}

export const groupOf = (r: RouteId): Group => GROUPS.find((g) => g.routes.some((x) => x.id === r)) ?? GROUPS[0]!

export function useRoute(): RouteId {
  const [r, setR] = useState(() => parseHash(location.hash))
  useEffect(() => {
    const on = () => {
      setR(parseHash(location.hash))
      window.scrollTo(0, 0)
    }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return r
}
