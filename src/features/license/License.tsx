/** Права: шаги со сроками назад от даты покупки, журнал часов, навыки. */
import { useState, type FormEvent } from 'react'
import { useApp } from '../../app/context'
import { D, ds } from '../../domain/dates'
import { FS } from '../../domain/format'
import { HI, HS, LICENSE_STEPS, SKILLS, dueLicense, hours } from '../../domain/goals'
import { Bar, Check } from '../../ui/ui'
import { newId } from '../../data/id'

export function License() {
  const { data, c, now, store, toast, removeWithUndo } = useApp()
  const [f, setF] = useState({ h: '', who: 'i' as 'i' | 's', date: '', note: '' })
  const step = (id: string, v: boolean) => store.put('steps', id, { done: v, date: ds(now) })
  const hi = hours(data.drives, 'i')
  const hs = hours(data.drives, 's')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const h = Number(f.h.replace(',', '.'))
    if (!(h > 0)) return
    store.put('drives', newId(), { h, who: f.who, date: f.date || ds(now), note: f.note.trim() })
    setF({ h: '', who: f.who, date: '', note: '' })
    toast('Поездка записана')
  }
  return (
    <section className="view">
      <div className="g2">
        <div className="stack">
          <h2>Права категории B</h2>
          <p className="m">Сроки отсчитаны назад от даты покупки: до 3 месяцев на автошколу и два месяца на самостоятельную практику.</p>
          <div>
            {LICENSE_STEPS.map((x) => {
              const d = dueLicense(x.before, c.end)
              const done = !!data.steps[x.id]?.done
              return (
                <Check
                  key={x.id}
                  label={x.name}
                  checked={done}
                  onChange={(v) => step(x.id, v)}
                  right={done ? <span className="ok">Готово</span> : <span className={d < c.now ? 'red' : 'm'}>{d < c.now ? 'просрочено, ' : ''}до {FS(d)}</span>}
                />
              )
            })}
          </div>
          <p className="m">Госпошлина 1,25 МРП, в 2026 году 5 406 ₸, в 2027 сумма изменится вместе с МРП. После двух неудач на экзамене следующая попытка не раньше чем через месяц, поэтому держите запас. Стоимость курса уточните в автошколе.</p>
        </div>
        <div className="stack">
          <h2>Журнал вождения</h2>
          <div className="stack">
            <Bar name="С инструктором" a={hi} b={HI} text={`${hi} из ${HI} ч`} />
            <Bar name="Самостоятельно после получения прав" a={hs} b={HS} text={`${hs} из ${HS} ч`} />
            <p className="m">18 занятий это типичный курс, 30 часов самостоятельно это ориентир, не норматив. До получения прав ездить можно только с инструктором на учебной машине.</p>
          </div>
          <form className="f" onSubmit={submit}>
            <label>
              Часы
              <input type="number" min={0.25} max={12} step={0.25} required value={f.h} onChange={(e) => setF({ ...f, h: e.target.value })} />
            </label>
            <label>
              С кем
              <select value={f.who} onChange={(e) => setF({ ...f, who: e.target.value as 'i' | 's' })}>
                <option value="i">С инструктором</option>
                <option value="s">Самостоятельно, с правами</option>
              </select>
            </label>
            <label>
              Дата
              <input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
            </label>
            <label>
              Что отработал
              <input maxLength={120} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
            </label>
            <div>
              <button className="go">Записать поездку</button>
            </div>
          </form>
          <div>
            {[...data.drives]
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((d) => (
                <div className="tx" key={d.id}>
                  <div>
                    {d.note || 'Поездка'}
                    <br />
                    <small>
                      {FS(D(d.date))}, {d.who === 'i' ? 'с инструктором' : 'самостоятельно'}
                    </small>
                  </div>
                  <span className="a">{+d.h} ч</span>
                  <button onClick={() => removeWithUndo('drives', d.id, 'Поездка удалена')} aria-label={'Удалить поездку ' + FS(D(d.date))}>
                    Удалить
                  </button>
                </div>
              ))}
          </div>
          <h2>Навыки до покупки</h2>
          <div>
            {SKILLS.map((x) => (
              <Check key={x.id} label={x.name} checked={!!data.steps[x.id]?.done} onChange={(v) => step(x.id, v)} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
