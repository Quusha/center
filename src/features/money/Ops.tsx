/** Операции: запись, поиск, правка, удаление с «Вернуть», расходы по категориям. */
import { useRef, useState, type FormEvent } from 'react'
import { useApp } from '../../app/context'
import { D, ds, mk } from '../../domain/dates'
import { FS, N, T, num } from '../../domain/format'
import { net, sumType } from '../../domain/money'
import type { Tx, TxType } from '../../domain/types'
import { Bar, MoneyField } from '../../ui/ui'
import { newId } from '../../data/id'
import { CAT, TY, TY_FORM } from './cats'

const catsFor = (t: TxType): readonly string[] | undefined => (t === 'out' || t === 'in' ? CAT[t] : undefined)

export function Ops() {
  const { data, now, snap, store, toast, removeWithUndo } = useApp()
  const cur = mk(now)
  const months = [...new Set([cur, ...data.tx.map((t) => t.date.slice(0, 7))])].sort().reverse()
  const [month, setMonth] = useState(cur)
  const [q, setQ] = useState('')
  const [edit, setEdit] = useState<Tx | null>(null)
  const blank = (type: TxType = 'out') => ({ type, sum: '', cat: catsFor(type)?.[0] ?? '', date: '', note: '' })
  const [f, setF] = useState(blank())
  const head = useRef<HTMLHeadingElement>(null)
  const v = months.includes(month) ? month : cur
  const a = data.tx.filter((t) => t.date.startsWith(v))
  const o = sumType(a, 'out')
  const ql = q.toLowerCase()
  const list = a
    .filter((t) => !ql || (TY[t.type] + t.cat + t.note).toLowerCase().includes(ql))
    .sort((x, y) => y.date.localeCompare(x.date) || y.at - x.at)
  const by: Record<string, number> = {}
  for (const t of a) if (t.type === 'out') by[t.cat] = (by[t.cat] ?? 0) + t.amount

  const end = (type?: TxType) => {
    setEdit(null)
    setF(blank(type))
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const amount = N(f.sum)
    if (!amount) return toast('Введите сумму больше нуля.')
    const cs = catsFor(f.type)
    store.put('tx', edit?.id ?? newId(), {
      type: f.type,
      amount,
      cat: cs ? f.cat : '',
      date: f.date || ds(now),
      note: f.note.trim(),
      at: edit?.at ?? Date.now(),
    })
    toast('Записано: ' + TY[f.type].toLowerCase() + ', ' + T(amount))
    end(f.type)
  }
  const startEdit = (t: Tx) => {
    setEdit(t)
    setF({ type: t.type, sum: num(t.amount), cat: t.cat || catsFor(t.type)?.[0] || '', date: t.date, note: t.note })
    head.current?.scrollIntoView({ block: 'center' })
  }
  const cs = catsFor(f.type)

  return (
    <section className="view">
      <div className="g2">
        <div className="stack">
          <h2 ref={head}>{edit ? 'Изменить операцию' : 'Записать операцию'}</h2>
          <form className="f" onSubmit={submit}>
            <label>
              Что произошло
              <select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as TxType, cat: catsFor(e.target.value as TxType)?.[0] ?? '' })}>
                {TY_FORM.map(([k, t]) => (
                  <option key={k} value={k}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <MoneyField label="Сумма, ₸" required value={f.sum} onChange={(s) => setF({ ...f, sum: s })} />
            {cs && (
              <label>
                Категория
                <select value={f.cat} onChange={(e) => setF({ ...f, cat: e.target.value })}>
                  {cs.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Дата
              <input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
            </label>
            <label>
              Комментарий
              <input maxLength={120} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
            </label>
            <div className="btns">
              <button className="go">{edit ? 'Сохранить' : 'Записать'}</button>
              {edit && (
                <>
                  <button type="button" onClick={() => end()}>
                    Отмена
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      removeWithUndo('tx', edit.id, 'Операция удалена')
                      end()
                    }}
                  >
                    Удалить
                  </button>
                </>
              )}
            </div>
          </form>
          <p className="m">Деньги на взнос записывайте отдельно как «Отложил на взнос»: расходом они не считаются. Дату можно не ставить, тогда запишется сегодня.</p>
          <h2>Расходы по категориям</h2>
          <div className="stack">
            {Object.entries(by)
              .sort((x, y) => y[1] - x[1])
              .map(([k, n]) => (
                <Bar key={k} name={k} a={n} b={o} text={T(n)} />
              ))}
            {!o && <p className="m">Появятся после первых расходов.</p>}
          </div>
        </div>
        <div className="stack">
          <div className="f">
            <label>
              Месяц
              <select value={v} onChange={(e) => setMonth(e.target.value)}>
                {months.map((m) => (
                  <option key={m} value={m}>
                    {D(m + '-01').toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' })}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Поиск
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
          </div>
          <p>
            Доход <b>{T(sumType(a, 'in'))}</b>, расход <b>{T(o)}</b>, на взнос <b>{T(net(a))}</b>
          </p>
          <div>
            {list.length ? (
              list.map((t) => (
                <div className="tx" key={t.id}>
                  <div>
                    {t.cat || TY[t.type]}
                    <br />
                    <small>
                      {FS(D(t.date))}
                      {t.note ? ', ' + t.note : ''}
                    </small>
                  </div>
                  <span className={'a ' + (t.type === 'in' || t.type === 'save' ? 'ok' : '')}>
                    {t.type === 'in' ? '+' : t.type === 'save' ? '' : '−'}
                    {T(t.amount)}
                  </span>
                  <button onClick={() => startEdit(t)} aria-label={`Изменить: ${t.cat || TY[t.type]}, ${FS(D(t.date))}`}>
                    Изменить
                  </button>
                </div>
              ))
            ) : (
              <p className="m">Записей нет. Начните с последнего дохода и сегодняшних трат.</p>
            )}
          </div>
          {!snap.allTx && (
            <p className="m">
              Показаны операции за последние 13 месяцев.{' '}
              <button className="link" onClick={() => store.loadAllTx()}>
                Загрузить старые
              </button>
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
