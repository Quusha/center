/**
 * Импорт и экспорт всей базы в JSON (ТЗ, раздел 6, «Перенос»).
 * Формат: { schema: 1, exportedAt, collections: { имя: { id: документ } } }.
 * Повторный импорт не создаёт дублей: id сохраняются, документ перезаписывается.
 */
import { collection, doc, getDocs, writeBatch, type DocumentData, type Firestore } from 'firebase/firestore'
import { COLLECTIONS, SINGLE_ID, okId, schemaFor, type Col } from './schemas'

export const SCHEMA = 1
export const MAX_IMPORT_BYTES = 20 * 1024 * 1024

export interface Parsed {
  docs: Partial<Record<Col, Record<string, DocumentData>>>
  counts: { col: Col; ok: number; bad: number }[]
  unknown: string[]
  total: number
}

export type ParseResult = { ok: true; value: Parsed } | { ok: false; message: string }

export function parseBackup(text: string): ParseResult {
  let j: unknown
  try {
    j = JSON.parse(text)
  } catch {
    return { ok: false, message: 'Файл не похож на JSON. Выберите копию, скачанную из приложения.' }
  }
  if (!j || typeof j !== 'object') return { ok: false, message: 'В файле нет данных.' }
  const o = j as { schema?: unknown; collections?: unknown }
  if (o.schema !== SCHEMA) return { ok: false, message: `Неизвестная версия файла. Ожидается schema: ${SCHEMA}.` }
  if (!o.collections || typeof o.collections !== 'object') return { ok: false, message: 'В файле нет раздела collections.' }
  const src = o.collections as Record<string, unknown>
  const docs: Parsed['docs'] = {}
  const counts: Parsed['counts'] = []
  const unknown: string[] = []
  let total = 0
  for (const name of Object.keys(src)) {
    if (!(COLLECTIONS as readonly string[]).includes(name)) {
      const v = src[name]
      if (v && typeof v === 'object' && Object.keys(v).length) unknown.push(name)
      continue
    }
  }
  for (const col of COLLECTIONS) {
    const m = src[col]
    if (!m || typeof m !== 'object') continue
    let ok = 0
    let bad = 0
    const out: Record<string, DocumentData> = {}
    for (const [id, v] of Object.entries(m as Record<string, unknown>)) {
      const single = SINGLE_ID[col]
      if (!okId(id) || (single && id !== single)) {
        bad++
        continue
      }
      const r = schemaFor(col, id).safeParse(v)
      if (r.success) {
        out[id] = r.data as DocumentData
        ok++
      } else bad++
    }
    if (ok || bad) counts.push({ col, ok, bad })
    if (ok) docs[col] = out
    total += ok
  }
  return { ok: true, value: { docs, counts, unknown, total } }
}

/**
 * Запись импорта пакетами. Промис не ждём для обновления экрана:
 * без сети пакеты применятся локально и уйдут при появлении связи.
 */
export function writeImport(db: Firestore, uid: string, p: Parsed): Promise<void> {
  const now = Date.now()
  const all: [Col, string, DocumentData][] = []
  for (const col of COLLECTIONS) for (const [id, v] of Object.entries(p.docs[col] ?? {})) all.push([col, id, v])
  const commits: Promise<void>[] = []
  for (let i = 0; i < all.length; i += 400) {
    const b = writeBatch(db)
    for (const [col, id, v] of all.slice(i, i + 400))
      b.set(doc(db, 'users', uid, col, id), { ...v, createdAt: v.createdAt ?? now, updatedAt: now })
    commits.push(b.commit())
  }
  return Promise.all(commits).then(() => undefined)
}

/** Экспорт всей базы, включая операции старше 13 месяцев */
export async function exportAll(db: Firestore, uid: string, today: string): Promise<string> {
  const collections: Record<string, Record<string, DocumentData>> = {}
  for (const col of COLLECTIONS) {
    const s = await getDocs(collection(db, 'users', uid, col))
    const m: Record<string, DocumentData> = {}
    s.forEach((d) => {
      m[d.id] = d.data()
    })
    collections[col] = m
  }
  return JSON.stringify({ schema: SCHEMA, exportedAt: today, collections }, null, 2)
}

export function download(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
