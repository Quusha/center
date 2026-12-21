/**
 * Хранилище приложения поверх Firestore.
 *
 * Правила синхронизации (ТЗ, раздел 5):
 * - экран обновляется сразу из локального снимка, промис записи не ждём;
 * - индикатор «Сохранено / Ждёт сети / Ошибка» из hasPendingWrites и ошибок;
 * - отметки привычек пишутся по полю done.<habitId>;
 * - подписки открываются один раз; операции за 13 месяцев плюс все save и take.
 */
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  onSnapshot,
  query,
  setDoc,
  where,
  type DocumentData,
  type Firestore,
  type Query,
  type QuerySnapshot,
  type Unsubscribe,
} from 'firebase/firestore'
import { am, mk } from '../domain/dates'
import { emptyData, type AppData } from '../domain/state'
import type { Body, Drive, Extra, Habit, Mark, Move, Pay, PhdProfile, PhdProgram, Plan, Review, Settings, Step, Tx, Weight } from '../domain/types'
import { schemaFor, type Col } from './schemas'

export type SyncState = 'saved' | 'pending' | 'offline' | 'error'

export interface StoreSnapshot {
  data: AppData
  ready: boolean
  sync: SyncState
  syncError: string
  denied: boolean
  allTx: boolean
}

export const TX_MONTHS = 13

type Raw = Record<string, Record<string, DocumentData>>

const rows = <T>(m: Record<string, DocumentData> | undefined): T[] =>
  Object.entries(m ?? {}).map(([id, v]) => ({ ...v, id }) as T)
const byId = <T>(m: Record<string, DocumentData> | undefined): Record<string, T> =>
  Object.fromEntries(Object.entries(m ?? {}).map(([id, v]) => [id, { ...v, id } as T]))

/** Нормализация документа по схеме: недостающие поля получают значения по умолчанию */
function clean(col: Col, id: string, v: DocumentData): DocumentData | null {
  const r = schemaFor(col, id).safeParse(v)
  return r.success ? (r.data as DocumentData) : null
}

export class Store {
  private db: Firestore
  private uid: string
  private raw: Raw = {}
  private txRecent: Record<string, DocumentData> = {}
  private txSaves: Record<string, DocumentData> = {}
  private pendingBy = new Map<string, boolean>()
  private got = new Set<string>()
  private subs: Unsubscribe[] = []
  private recentUnsub: Unsubscribe | null = null
  private inFlight = 0
  private listeners = new Set<() => void>()
  private snap: StoreSnapshot = { data: emptyData(), ready: false, sync: 'saved', syncError: '', denied: false, allTx: false }
  private expected = 0

  constructor(db: Firestore, uid: string) {
    this.db = db
    this.uid = uid
  }

  // ---------- подписка для React (useSyncExternalStore) ----------
  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }
  getSnapshot = (): StoreSnapshot => this.snap

  private emit(patch: Partial<StoreSnapshot>): void {
    this.snap = { ...this.snap, ...patch }
    for (const fn of this.listeners) fn()
  }

  private col(name: string) {
    return collection(this.db, 'users', this.uid, name)
  }

  // ---------- чтение ----------
  start(): void {
    const plain: Col[] = ['plan', 'pays', 'extras', 'steps', 'drives', 'habits', 'marks', 'body', 'weights', 'moves', 'reviews', 'phd', 'settings']
    this.expected = plain.length + 2
    for (const c of plain) this.listen(c, this.col(c), (s) => this.take(c, s))
    this.listen('tx-save', query(this.col('tx'), where('type', 'in', ['save', 'take'])), (s) => {
      this.txSaves = this.docs('tx', s)
    })
    this.listenRecent(false)
    addEventListener('online', this.onNet)
    addEventListener('offline', this.onNet)
  }

  stop(): void {
    this.subs.forEach((u) => u())
    this.recentUnsub?.()
    this.subs = []
    removeEventListener('online', this.onNet)
    removeEventListener('offline', this.onNet)
  }

  /** Операции за последние 13 месяцев или все, если владелец попросил старое */
  private listenRecent(all: boolean): void {
    this.recentUnsub?.()
    const cutoff = am(mk(new Date()), -(TX_MONTHS - 1)) + '-01'
    const q = all ? this.col('tx') : query(this.col('tx'), where('date', '>=', cutoff))
    this.recentUnsub = this.listen('tx', q, (s) => {
      this.txRecent = this.docs('tx', s)
    }, false)
  }

  loadAllTx(): void {
    if (this.snap.allTx) return
    this.emit({ allTx: true })
    this.listenRecent(true)
  }

  private listen(
    key: string,
    q: Query<DocumentData>,
    apply: (s: QuerySnapshot) => void,
    keep = true,
  ): Unsubscribe {
    const u = onSnapshot(
      q,
      { includeMetadataChanges: true },
      (s: QuerySnapshot) => {
        apply(s)
        this.pendingBy.set(key, s.metadata.hasPendingWrites)
        this.got.add(key)
        this.rebuild()
      },
      (e: { code?: string; message?: string }) => {
        if (e.code === 'permission-denied') this.emit({ denied: true, ready: true })
        else this.emit({ sync: 'error', syncError: 'Не удалось загрузить данные. Откройте страницу заново.' })
      },
    )
    if (keep) this.subs.push(u)
    return u
  }

  private docs(col: Col, s: QuerySnapshot): Record<string, DocumentData> {
    const o: Record<string, DocumentData> = {}
    s.forEach((d) => {
      const v = clean(col, d.id, d.data())
      if (v) o[d.id] = v
    })
    return o
  }

  private take(col: Col, s: QuerySnapshot): void {
    this.raw[col] = this.docs(col, s)
  }

  private onNet = (): void => this.rebuild()

  private rebuild(): void {
    const r = this.raw
    const phdAll = byId<PhdProgram>(r.phd)
    const profileRaw = phdAll.profile as unknown as (PhdProfile & { id: string }) | undefined
    delete phdAll.profile
    const data: AppData = {
      plan: (r.plan?.main as Plan | undefined) ?? null,
      tx: rows<Tx>({ ...this.txSaves, ...this.txRecent }),
      pays: rows<Pay>(r.pays),
      extras: rows<Extra>(r.extras),
      steps: byId<Step>(r.steps),
      drives: rows<Drive>(r.drives),
      habits: rows<Habit>(r.habits).sort((x, y) => x.at - y.at),
      marks: byId<Mark>(r.marks),
      body: (r.body?.main as Body | undefined) ?? null,
      weights: rows<Weight>(r.weights),
      moves: rows<Move>(r.moves),
      reviews: byId<Review>(r.reviews),
      phd: phdAll,
      profile: profileRaw ?? null,
      settings: (r.settings?.main as Settings | undefined) ?? null,
    }
    this.emit({ data, ready: this.got.size >= this.expected, ...this.syncPatch() })
  }

  private syncPatch(): Pick<StoreSnapshot, 'sync'> | object {
    if (this.snap.sync === 'error') return {}
    const pending = this.inFlight > 0 || [...this.pendingBy.values()].some(Boolean)
    return { sync: !pending ? 'saved' : navigator.onLine ? 'pending' : 'offline' }
  }

  // ---------- запись ----------
  private track(p: Promise<unknown>): void {
    this.inFlight++
    this.emit(this.syncPatch())
    p.then(
      () => {
        this.inFlight--
        this.emit(this.syncPatch())
      },
      (e: { code?: string }) => {
        this.inFlight--
        this.emit({
          sync: 'error',
          syncError:
            e?.code === 'permission-denied'
              ? 'Нет доступа к базе. Проверьте UID в правилах Firestore.'
              : 'Не сохранилось. Повторите запись.',
        })
      },
    )
  }

  /** Сбросить состояние ошибки после того, как владелец её увидел */
  clearError(): void {
    this.emit({ sync: 'saved', syncError: '' })
    this.emit(this.syncPatch())
  }

  private exists(col: Col, id: string): boolean {
    if (col === 'tx') return !!(this.txRecent[id] || this.txSaves[id])
    return !!this.raw[col]?.[id]
  }

  /**
   * Создать или обновить запись. Поля сливаются (побеждает последняя запись поля).
   * Не ждём промис: экран обновится из локального снимка.
   */
  put<T extends object>(col: Col, id: string, value: T): void {
    const now = Date.now()
    const v: DocumentData = { ...value, updatedAt: now }
    delete v.id
    if (!this.exists(col, id)) v.createdAt = (value as { createdAt?: number }).createdAt ?? now
    this.track(setDoc(doc(this.db, 'users', this.uid, col, id), v, { merge: true }))
  }

  /** Полная замена документа: для записей, где поле может исчезнуть */
  replace<T extends object>(col: Col, id: string, value: T): void {
    const now = Date.now()
    const v: DocumentData = { ...value, updatedAt: now }
    delete v.id
    v.createdAt = (value as { createdAt?: number }).createdAt ?? now
    this.track(setDoc(doc(this.db, 'users', this.uid, col, id), v))
  }

  remove(col: Col, id: string): void {
    this.track(deleteDoc(doc(this.db, 'users', this.uid, col, id)))
  }

  /** Отметка привычки: только поле done.<habitId>, чтобы устройства не стирали друг друга */
  mark(date: string, habitId: string, value: boolean): void {
    this.track(
      setDoc(
        doc(this.db, 'users', this.uid, 'marks', date),
        { done: { [habitId]: value ? true : deleteField() }, updatedAt: Date.now() },
        { merge: true },
      ),
    )
  }

  /** Исходный документ для «Вернуть» и для экспорта */
  rawDoc(col: Col, id: string): DocumentData | undefined {
    if (col === 'tx') return this.txRecent[id] ?? this.txSaves[id]
    return this.raw[col]?.[id]
  }
}
