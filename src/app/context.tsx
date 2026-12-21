/** Контекст приложения: хранилище, текущее время, сообщения с «Вернуть». */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { Store, StoreSnapshot } from '../data/store'
import type { Col } from '../data/schemas'
import { calc, type Calc } from '../domain/money'
import { wt, type WeightView } from '../domain/weight'
import type { AppData } from '../domain/state'

export const UNDO_MS = 7000

interface Toast {
  id: number
  text: string
  undo?: () => void
}

interface Ctx {
  store: Store
  snap: StoreSnapshot
  data: AppData
  now: Date
  c: Calc
  w: WeightView | null
  uid: string
  toast: (text: string, undo?: () => void) => void
  /** Удалить запись с кнопкой «Вернуть» на 7 секунд */
  removeWithUndo: (col: Col, id: string, label: string) => void
}

const C = createContext<Ctx | null>(null)

export function useApp(): Ctx {
  const v = useContext(C)
  if (!v) throw new Error('useApp вне AppProvider')
  return v
}

/** Текущее время, обновляется раз в минуту и при возврате на вкладку: дата меняется после полуночи */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const tick = () => setNow((p) => (new Date().getDate() !== p.getDate() || Date.now() - p.getTime() > 60000 ? new Date() : p))
    const t = setInterval(tick, 60000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  return now
}

export function AppProvider({ store, uid, children }: { store: Store; uid: string; children: ReactNode }) {
  const snap = useSyncExternalStore(store.subscribe, store.getSnapshot)
  const now = useNow()
  const [t, setT] = useState<Toast | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const data = snap.data

  const toast = useCallback((text: string, undo?: () => void) => {
    clearTimeout(timer.current)
    setT({ id: Date.now(), text, undo })
    timer.current = setTimeout(() => setT(null), UNDO_MS)
  }, [])

  const removeWithUndo = useCallback(
    (col: Col, id: string, label: string) => {
      const orig = store.rawDoc(col, id)
      store.remove(col, id)
      toast(label, orig ? () => store.replace(col, id, orig) : undefined)
    },
    [store, toast],
  )

  const c = useMemo(() => calc(data, now), [data, now])
  const w = useMemo(() => wt(data.weights, data.body, now), [data.weights, data.body, now])

  const value = useMemo<Ctx>(() => ({ store, snap, data, now, c, w, uid, toast, removeWithUndo }), [store, snap, data, now, c, w, uid, toast, removeWithUndo])

  return (
    <C.Provider value={value}>
      {children}
      <div role="status" aria-live="polite">
        {t && (
          <div className="toast" key={t.id}>
            <span>{t.text}</span>
            {t.undo && (
              <button
                onClick={() => {
                  t.undo?.()
                  setT(null)
                }}
              >
                Вернуть
              </button>
            )}
          </div>
        )}
      </div>
    </C.Provider>
  )
}
