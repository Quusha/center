/** Дисциплина: расписание, минимум на тяжёлый день, семь дней, серия, проценты. */
import { useState, type FormEvent } from 'react'
import { useApp } from '../../app/context'
import { addDays, ds, startOfDay, wd } from '../../domain/dates'
import { FS } from '../../domain/format'
import { did, on, recentHabits, streak } from '../../domain/habits'
import type { Habit } from '../../domain/types'
import { newId } from '../../data/id'
import presets from '../../content/habit-presets.json'

const DN = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
const AREAS = ['Здоровье', 'Деньги', 'Права', 'Учёба и работа', 'Быт']
const NEW_LIMIT = 3

interface Form {
  name: string
  min: string
  area: string
  days: boolean[]
}
const blank = (): Form => ({ name: '', min: '', area: AREAS[0]!, days: [true, true, true, true, true, true, true] })

export function Habits() {
  const { data, now, store, toast, removeWithUndo } = useApp()
  const [f, setF] = useState<Form>(blank)
  const [edit, setEdit] = useState<Habit | null>(null)
  const t = startOfDay(now)

  const warnNew = () => {
    if (recentHabits(data.habits, now) + 1 > NEW_LIMIT) toast('Добавлено. Больше трёх новых привычек сразу держать труднее.')
    else toast('Привычка добавлена')
  }
  const end = () => {
    setEdit(null)
    setF(blank())
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const name = f.name.trim()
    const days = f.days.flatMap((x, i) => (x ? [i] : []))
    if (!name) return
    if (!days.length) return toast('Выберите хотя бы один день.')
    store.put('habits', edit?.id ?? newId(), { name, min: f.min.trim(), area: f.area, days, from: edit?.from ?? ds(now), at: edit?.at ?? Date.now() })
    if (edit) toast('Привычка сохранена')
    else warnNew()
    end()
  }
  const startEdit = (h: Habit) => {
    setEdit(h)
    setF({ name: h.name, min: h.min, area: h.area, days: DN.map((_, i) => h.days.includes(i)) })
    document.getElementById('h-form')?.scrollIntoView({ block: 'center' })
    document.getElementById('h-name')?.focus({ preventScroll: true })
  }

  return (
    <section className="view">
      <div className="g2">
        <div className="stack">
          <h2>Мои привычки</h2>
          <p className="m">Нажмите на день, чтобы отметить выполнение. Видны последние семь дней, пунктиром показаны дни вне расписания.</p>
          <div>
            {data.habits.length ? (
              data.habits.map((h) => (
                <div className="hb" key={h.id}>
                  <div className="row">
                    <div>
                      <b>{h.name}</b>
                      <br />
                      <small>
                        {h.area}
                        {h.min ? ', минимум: ' + h.min : ''}. Серия: {streak(h, data.marks, now)}
                      </small>
                    </div>
                    <button onClick={() => startEdit(h)} aria-label={'Изменить: ' + h.name}>
                      Изменить
                    </button>
                  </div>
                  <div className="dd">
                    {Array.from({ length: 7 }, (_, i) => {
                      const d = addDays(t, i - 6)
                      const k = did(data.marks, h, d)
                      return (
                        <button
                          key={i}
                          aria-pressed={k}
                          aria-label={`${h.name}, ${FS(d)}`}
                          disabled={!on(h, d) && !k}
                          onClick={() => store.mark(ds(d), h.id, !k)}
                        >
                          {DN[wd(d)]}
                          <br />
                          {d.getDate()}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))
            ) : (
              <p>Список пуст. Начните с одного из готовых вариантов.</p>
            )}
          </div>
        </div>
        <div className="stack">
          <h2 id="h-form">{edit ? 'Изменить привычку' : 'Новая привычка'}</h2>
          <form className="f" onSubmit={submit}>
            <label className="full">
              Что делаю
              <input id="h-name" maxLength={80} required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
            </label>
            <label className="full">
              Минимум на тяжёлый день
              <input maxLength={80} placeholder="Например, 5 минут" value={f.min} onChange={(e) => setF({ ...f, min: e.target.value })} />
            </label>
            <label>
              Направление
              <select value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })}>
                {AREAS.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </label>
            <fieldset className="wd">
              <legend>По каким дням</legend>
              {DN.map((n, i) => (
                <label key={n}>
                  <input type="checkbox" checked={f.days[i]} onChange={(e) => setF({ ...f, days: f.days.map((x, j) => (j === i ? e.target.checked : x)) })} />
                  {n}
                </label>
              ))}
            </fieldset>
            <div className="full btns">
              <button className="go">{edit ? 'Сохранить' : 'Добавить привычку'}</button>
              {edit && (
                <>
                  <button type="button" onClick={end}>
                    Отмена
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      removeWithUndo('habits', edit.id, 'Привычка удалена')
                      end()
                    }}
                  >
                    Удалить
                  </button>
                </>
              )}
            </div>
          </form>
          <h3>Готовые варианты под ваши цели</h3>
          <div className="pre">
            {presets
              .filter((x) => !data.habits.some((h) => h.name === x.name))
              .map((x) => (
                <button
                  key={x.name}
                  onClick={() => {
                    store.put('habits', newId(), { name: x.name, min: x.min, area: x.area, days: x.days, from: ds(now), at: Date.now() })
                    warnNew()
                  }}
                >
                  {x.name}
                </button>
              ))}
          </div>
          <h3>Правила</h3>
          <p>Начните с трёх привычек. Новую добавляйте, когда две недели подряд держите 80%.</p>
          <p>Один пропуск ничего не портит. Главное не пропустить второй раз подряд: в тяжёлый день сделайте минимум и ставьте отметку.</p>
        </div>
      </div>
    </section>
  )
}
