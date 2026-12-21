/**
 * Вес: график с плановой линией, среднее, талия, активность.
 * Правила безопасности обязательны (ТЗ, раздел 8). Без калорий и стыдящих слов.
 */
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useApp } from '../../app/context'
import { D, addDays, days, ds, monday, startOfDay } from '../../domain/dates'
import { F, FN, FS, KG, minus } from '../../domain/format'
import { CALM_RATE, checkGoal, needsDoctor, nextStage, plannedRate, type WeightView } from '../../domain/weight'
import type { Body } from '../../domain/types'
import { Bar } from '../../ui/ui'
import { newId } from '../../data/id'
import { useAddWeight } from './useAddWeight'

const KINDS = ['Быстрая ходьба', 'Силовая тренировка', 'Бег', 'Велосипед', 'Плавание', 'Спортивная игра', 'Другое']

export function Weight() {
  const { data, w, now, store, toast, removeWithUndo } = useApp()
  const body = data.body
  const sm = ds(monday(now))
  const wm = data.moves.filter((m) => m.date >= sm && m.date <= ds(now))
  const mins = wm.reduce((a, m) => a + m.min, 0)
  const pw = new Set(wm.filter((m) => m.kind === 'Силовая тренировка').map((m) => m.date)).size
  const st = body && w ? nextStage(body, w.cur) : null
  const addWeight = useAddWeight()
  const [m, setM] = useState({ kg: '', waist: '', date: '' })
  const [mv, setMv] = useState({ kind: KINDS[0]!, min: '', date: '' })

  return (
    <section className="view">
      {body && w && (
        <div className="nums">
          <div>
            <b>{st ? KG(st.kg) : KG(body.goal)}</b>
            <small>{st ? `ближайший этап ${st.n} из ${st.total}, минус ${st.n * 5}% от старта` : 'цель достигнута'}</small>
          </div>
          <div>
            <b>{KG(w.cur)}</b>
            <small>{w.a.length ? 'среднее последних измерений' : 'вес на старте'}</small>
          </div>
          <div>
            <b>{minus(KG(w.cur - body.start))}</b>
            <small>изменение с начала</small>
          </div>
          <div>
            <b>{KG(plannedRate(body))}</b>
            <small>в неделю по плану</small>
          </div>
        </div>
      )}
      {body && w && <Chart w={w} body={body} />}
      <div className="g2">
        <div className="stack">
          <h2>Цель по весу</h2>
          <GoalForm />
          <h2>Измерения</h2>
          <form
            className="f"
            onSubmit={(e) => {
              e.preventDefault()
              if (addWeight(m.kg, m.waist, m.date || ds(now))) setM({ kg: '', waist: '', date: '' })
            }}
          >
            <label>
              Вес, кг
              <input inputMode="decimal" required autoComplete="off" value={m.kg} onChange={(e) => setM({ ...m, kg: e.target.value })} />
            </label>
            <label>
              Талия, см
              <input inputMode="decimal" autoComplete="off" value={m.waist} onChange={(e) => setM({ ...m, waist: e.target.value })} />
            </label>
            <label>
              Дата
              <input type="date" max={ds(now)} value={m.date} onChange={(e) => setM({ ...m, date: e.target.value })} />
            </label>
            <div>
              <button className="go">Записать</button>
            </div>
          </form>
          <p className="m">Хватит одного или двух взвешиваний в неделю, утром в одинаковых условиях. Смотрите на среднее, а не на отдельный день.</p>
          <div>
            {w &&
              [...w.a]
                .reverse()
                .slice(0, 30)
                .map((x) => (
                  <div className="tx" key={x.id}>
                    <div>
                      {F(D(x.id))}
                      {x.waist ? (
                        <>
                          <br />
                          <small>талия {String(+x.waist).replace('.', ',')} см</small>
                        </>
                      ) : null}
                    </div>
                    <span className="a">{KG(x.kg)}</span>
                    <button onClick={() => removeWithUndo('weights', x.id, 'Измерение удалено')} aria-label={'Удалить измерение ' + F(D(x.id))}>
                      Удалить
                    </button>
                  </div>
                ))}
          </div>
        </div>
        <div className="stack">
          <h2>Активность за неделю</h2>
          <div className="stack">
            <Bar name="Минуты с понедельника" a={mins} b={150} text={`${mins} из 150`} />
            <Bar name="Дни с силовой" a={pw} b={2} text={`${pw} из 2`} />
          </div>
          <form
            className="f"
            onSubmit={(e) => {
              e.preventDefault()
              const n = Number(mv.min)
              if (!(n > 0)) return
              store.put('moves', newId(), { kind: mv.kind, min: n, date: mv.date || ds(now) })
              setMv({ ...mv, min: '', date: '' })
              toast('Активность записана')
            }}
          >
            <label>
              Что делал
              <select value={mv.kind} onChange={(e) => setMv({ ...mv, kind: e.target.value })}>
                {KINDS.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label>
              Минут
              <input type="number" min={1} max={600} required value={mv.min} onChange={(e) => setMv({ ...mv, min: e.target.value })} />
            </label>
            <label>
              Дата
              <input type="date" max={ds(now)} value={mv.date} onChange={(e) => setMv({ ...mv, date: e.target.value })} />
            </label>
            <div>
              <button className="go">Записать</button>
            </div>
          </form>
          <p className="m">
            Ориентир ВОЗ для взрослых:{' '}
            <a href="https://www.who.int/health-topics/noncommunicable-diseases/physical-activity" rel="noopener noreferrer" target="_blank">
              не меньше 150 минут
            </a>{' '}
            умеренной активности в неделю. Силовые два дня в неделю тоже входят в её рекомендации. Если сейчас активности почти нет, начните с 60 и прибавляйте постепенно.
          </p>
          <div>
            {[...data.moves]
              .sort((a, b) => b.date.localeCompare(a.date))
              .slice(0, 20)
              .map((x) => (
                <div className="tx" key={x.id}>
                  <div>
                    {x.kind}
                    <br />
                    <small>{FS(D(x.date))}</small>
                  </div>
                  <span className="a">{+x.min} мин</span>
                  <button onClick={() => removeWithUndo('moves', x.id, 'Запись удалена')} aria-label={`Удалить: ${x.kind}, ${FS(D(x.date))}`}>
                    Удалить
                  </button>
                </div>
              ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function GoalForm() {
  const { data, w, now, store } = useApp()
  const body = data.body
  const [f, setF] = useState({ height: '', start: '', goal: '', date: '' })
  const [dirty, setDirty] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  useEffect(() => {
    if (!dirty && body) setF({ height: String(body.height).replace('.', ','), start: String(body.start).replace('.', ','), goal: String(body.goal).replace('.', ','), date: body.date })
  }, [body, dirty])
  const set = (k: keyof typeof f) => (v: string) => {
    setDirty(true)
    setF((o) => ({ ...o, [k]: v }))
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const r = checkGoal({ height: FN(f.height), start: FN(f.start), goal: FN(f.goal), date: f.date }, body, now)
    if (!r.ok) {
      setMsg({
        ok: false,
        text: r.safeDate ? `${r.message} Безопасная дата: не раньше ${F(D(r.safeDate))}, спокойная: ${F(D(r.calmDate!))}.` : r.message,
      })
      return
    }
    store.put('body', 'main', { height: FN(f.height), start: FN(f.start), goal: FN(f.goal), date: r.date, from: r.from })
    setDirty(false)
    setMsg({ ok: true, text: 'Цель сохранена.' })
  }
  const st = body && w ? nextStage(body, w.cur) : null
  const passed = body && w ? (st ? st.n - 1 : Math.ceil((body.start - body.goal) / (body.start * 0.05) - 1e-9)) : 0
  const recalc = () => {
    if (!body || !w) return
    const d = ds(addDays(startOfDay(now), Math.ceil(((w.cur - body.goal) / CALM_RATE) * 7)))
    set('date')(d)
    setMsg({ ok: true, text: `Предлагаемая дата ${F(D(d))}: спокойный темп от текущего веса. Нажмите «Сохранить цель».` })
  }
  return (
    <>
      <form className="f" onSubmit={submit}>
        <label>
          Рост, см
          <input inputMode="decimal" required value={f.height} onChange={(e) => set('height')(e.target.value)} />
        </label>
        <label>
          Вес на старте, кг
          <input inputMode="decimal" required value={f.start} onChange={(e) => set('start')(e.target.value)} />
        </label>
        <label>
          Цель, кг
          <input inputMode="decimal" required value={f.goal} onChange={(e) => set('goal')(e.target.value)} />
        </label>
        <label>
          Достичь к
          <input type="date" value={f.date} onChange={(e) => set('date')(e.target.value)} />
        </label>
        <div>
          <button className="go">Сохранить цель</button>
        </div>
      </form>
      <p role="status" className={msg ? (msg.ok ? 'ok' : 'red') : undefined}>
        {msg?.text}
      </p>
      {body && passed > 0 && st && (
        <div className="note">
          Этап {passed} пройден. Можно пересчитать дату цели под текущий темп.{' '}
          <button type="button" className="link" onClick={recalc}>
            Пересчитать дату
          </button>
        </div>
      )}
      {body && needsDoctor(body) && (
        <p className="note warn">
          Цель больше 15% стартового веса или темп выше 0,7 кг в неделю. Такой план лучше согласовать с врачом.
        </p>
      )}
      {w && w.rate !== null && w.rate > 1 && (
        <p className="note warn">
          За последние недели вес уходит быстрее 1 кг в неделю. Сбавьте темп. Если вы этого не планировали или плохо себя чувствуете, обратитесь к врачу.
        </p>
      )}
      <p className="m">
        Если дату не указать, план возьмёт спокойный темп 0,5 кг в неделю. Быстрее 0,9 кг в неделю план не строится: CDC считает устойчивым темп{' '}
        <a href="https://www.cdc.gov/HEALTHYWEIGHT/LOSING_WEIGHT/" rel="noopener noreferrer" target="_blank">
          около 1 или 2 фунтов в неделю
        </a>
        , это 0,45-0,9 кг. План идёт этапами по 5% от стартового веса. Если есть хронические болезни или вы принимаете лекарства, согласуйте план с врачом.
      </p>
    </>
  )
}

function Chart({ w, body }: { w: WeightView; body: Body }) {
  const ref = useRef<HTMLDivElement>(null)
  const [W, setW] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  if (!w.a.length || !w.l)
    return (
      <div ref={ref} className="wc" style={{ marginBottom: 32 }}>
        <p className="m">График появится после первого измерения.</p>
      </div>
    )
  const X0 = D(w.a[0]!.id < body.from ? w.a[0]!.id : body.from)
  const X1 = D(body.date > w.l.id ? body.date : w.l.id)
  const ks = [...w.a.map((x) => x.kg), body.start, body.goal]
  const lo = Math.floor(Math.min(...ks) - 1)
  const hi = Math.ceil(Math.max(...ks) + 1)
  const n = Math.max(1, days(X0, X1))
  const x = (d: Date) => 44 + (days(X0, d) / n) * (W - 60)
  const y = (k: number) => 14 + ((hi - k) / (hi - lo)) * 210
  const pts = w.a.map((q) => [x(D(q.id)), y(q.kg)] as const)
  const gy = [hi, (hi + lo) / 2, lo]
  return (
    <div ref={ref} className="wc" style={{ marginBottom: 32 }}>
      <h2 style={{ marginBottom: 12 }}>Вес и плановая линия</h2>
      {W > 0 && (
        <svg viewBox={`0 0 ${W} 260`} role="img" aria-label={`График веса: сейчас ${KG(w.cur)}, цель ${KG(body.goal)}`}>
          {gy.map((k) => (
            <g key={k}>
              <path d={`M44 ${y(k)}H${W - 16}`} stroke="var(--line)" />
              <text x="0" y={y(k) + 5}>
                {String(k).replace('.', ',')}
              </text>
            </g>
          ))}
          <path d={`M${x(D(body.from))} ${y(body.start)}L${x(D(body.date))} ${y(body.goal)}`} stroke="var(--mut)" strokeWidth="2" strokeDasharray="6 5" fill="none" />
          <text x={W - 16} y={y(body.goal) + 17} textAnchor="end">
            Цель {KG(body.goal)}
          </text>
          <polyline points={pts.map((q) => q.join(',')).join(' ')} fill="none" stroke="var(--link)" strokeWidth="3" />
          {pts.map((q, i) => (
            <circle key={i} cx={q[0]} cy={q[1]} r="4.5" fill="var(--link)">
              <title>
                {FS(D(w.a[i]!.id))}: {KG(w.a[i]!.kg)}
              </title>
            </circle>
          ))}
          <text x="44" y="252">
            {FS(X0)}
          </text>
          <text x={W - 16} y="252" textAnchor="end">
            {F(X1)}
          </text>
        </svg>
      )}
    </div>
  )
}
