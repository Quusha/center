/** Сегодня: отметки, быстрый ввод веса и траты, «Требует внимания», итоги и разбор недели. */
import { useEffect, useState, type FormEvent } from 'react'
import { useApp } from '../../app/context'
import { attention, todayHabits } from '../../domain/attention'
import { ds, monday } from '../../domain/dates'
import { T, N } from '../../domain/format'
import { did, score, streak } from '../../domain/habits'
import { net, sumType } from '../../domain/money'
import { AttentionList, Bar, Check, Go, MoneyField, Select } from '../../ui/ui'
import { CAT } from '../money/cats'
import { useAddWeight } from '../weight/useAddWeight'
import { newId } from '../../data/id'

export function Today() {
  const { data, c, now, store, toast } = useApp()
  const t = ds(now)
  const th = todayHabits(data, now)
  const sm = ds(monday(now))
  const sc = score(data.habits, data.marks, 7, now)
  const wm = data.moves.filter((m) => m.date >= sm && m.date <= t)
  const mins = wm.reduce((a, m) => a + m.min, 0)
  const wt7 = data.tx.filter((x) => x.date >= sm && x.date <= t)
  const lr = Object.keys(data.reviews)
    .sort()
    .reverse()
    .find((k) => data.reviews[k]?.next)
  const addWeight = useAddWeight()
  const [kg, setKg] = useState('')
  const [sum, setSum] = useState('')
  const [cat, setCat] = useState<string>(CAT.out[0])

  const onWeight = (e: FormEvent) => {
    e.preventDefault()
    if (addWeight(kg, '', t)) setKg('')
  }
  const onSpend = (e: FormEvent) => {
    e.preventDefault()
    const a = N(sum)
    if (!a) return toast('Введите сумму больше нуля.')
    store.put('tx', newId(), { type: 'out', amount: a, cat, date: t, note: '', at: Date.now() })
    setSum('')
    toast('Записано: расход, ' + T(a))
  }

  return (
    <section className="view">
      {lr && (
        <p className="focus">
          Фокус: <b>{data.reviews[lr]!.next}</b>
        </p>
      )}
      <div className="g2">
        <div className="stack">
          <h2>Отметить сегодня</h2>
          <div>
            {th.length ? (
              th.map((h) => {
                const n = streak(h, data.marks, now)
                return (
                  <Check
                    key={h.id}
                    checked={did(data.marks, h, now)}
                    onChange={(v) => store.mark(t, h.id, v)}
                    label={
                      <>
                        {h.name}
                        {h.min && (
                          <>
                            <br />
                            <small>минимум: {h.min}</small>
                          </>
                        )}
                      </>
                    }
                    right={<span className="m">{n ? 'серия ' + n : ''}</span>}
                  />
                )
              })
            ) : (
              <p>
                {data.habits.length ? (
                  'На сегодня привычек нет.'
                ) : (
                  <>
                    Привычек пока нет. <Go to="habits">Добавить</Go>
                  </>
                )}
              </p>
            )}
          </div>
          <form className="f" onSubmit={onWeight}>
            <label>
              Вес сегодня, кг
              <input inputMode="decimal" autoComplete="off" value={kg} onChange={(e) => setKg(e.target.value)} />
            </label>
            <div>
              <button className="go">Записать вес</button>
            </div>
          </form>
          <form className="f" onSubmit={onSpend}>
            <MoneyField label="Трата сегодня, ₸" value={sum} onChange={setSum} />
            <Select label="Категория" value={cat} onChange={setCat} options={CAT.out.map((x) => [x, x] as const)} />
            <div>
              <button className="go">Записать трату</button>
            </div>
          </form>
        </div>
        <div className="stack">
          <h2>Требует внимания</h2>
          <AttentionList items={attention(data, c, now)} />
        </div>
      </div>
      <div className="g2" style={{ marginTop: 36 }}>
        <div className="stack">
          <h2>Итоги недели</h2>
          <div className="stack">
            {sc && <Bar name="Привычки за семь дней" a={sc.a} b={sc.b} text={`${sc.a} из ${sc.b}`} />}
            <Bar name="Активность" a={mins} b={150} text={`${mins} из 150 мин`} />
            <p>
              С понедельника потрачено <b>{T(sumType(wt7, 'out'))}</b>, отложено на взнос <b>{T(net(wt7))}</b>.
            </p>
          </div>
        </div>
        <Review weekKey={sm} />
      </div>
    </section>
  )
}

function Review({ weekKey }: { weekKey: string }) {
  const { data, store, toast } = useApp()
  const saved = data.reviews[weekKey]
  const [v, setV] = useState({ good: '', bad: '', next: '' })
  const [dirty, setDirty] = useState(false)
  useEffect(() => {
    if (!dirty) setV({ good: saved?.good ?? '', bad: saved?.bad ?? '', next: saved?.next ?? '' })
  }, [saved, dirty, weekKey])
  const set = (k: keyof typeof v) => (x: string) => {
    setDirty(true)
    setV((o) => ({ ...o, [k]: x }))
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    store.put('reviews', weekKey, { good: v.good.trim(), bad: v.bad.trim(), next: v.next.trim() })
    setDirty(false)
    toast('Разбор сохранён')
  }
  return (
    <div className="stack">
      <h2>Разбор недели</h2>
      <form className="stack" onSubmit={submit}>
        <label>
          Что получилось
          <textarea maxLength={600} value={v.good} onChange={(e) => set('good')(e.target.value)} />
        </label>
        <label>
          Что помешало
          <textarea maxLength={600} value={v.bad} onChange={(e) => set('bad')(e.target.value)} />
        </label>
        <label>
          Главный фокус дальше
          <input maxLength={160} value={v.next} onChange={(e) => set('next')(e.target.value)} />
        </label>
        <button className="go">Сохранить разбор</button>
      </form>
      <p className="m">Достаточно десяти минут раз в неделю, например в воскресенье. Фокус появится вверху этого экрана.</p>
    </div>
  )
}
