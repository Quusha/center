/** Машина: план, два вида кредита, остаток после покупки, сравнение моделей. */
import { useEffect, useState, type FormEvent } from 'react'
import { useApp } from '../../app/context'
import { D, ds, startOfDay } from '../../domain/dates'
import { F, ML, N, T, num } from '../../domain/format'
import { DEFAULT_PLAN, loan } from '../../domain/money'
import type { Plan, Prog } from '../../domain/types'
import { MoneyField, Src } from '../../ui/ui'
import { CARS, CARS_CHECKED, CARS_REGION, LGOT, carById, pricesStale } from './cars'

type FormState = Record<'inc' | 'exp' | 'start' | 'date' | 'price' | 'down' | 'rate' | 'term' | 'extra' | 'own', string> & { prog: Prog; car: string }

const toForm = (p: Plan, has: boolean): FormState => ({
  inc: has || p.inc ? num(p.inc) : '',
  exp: has || p.exp ? num(p.exp) : '',
  start: has || p.start ? num(p.start) : '',
  date: p.date,
  price: num(p.price),
  down: String(p.down),
  prog: p.prog,
  rate: String(p.rate),
  term: String(p.term),
  extra: num(p.extra),
  own: num(p.own),
  car: p.car,
})

const fromForm = (f: FormState): Omit<Plan, 'created'> => ({
  inc: N(f.inc),
  exp: N(f.exp),
  start: N(f.start),
  date: f.date || DEFAULT_PLAN.date,
  price: N(f.price),
  down: Math.min(100, Math.max(0, Number(f.down.replace(',', '.')) || 0)),
  prog: f.prog,
  rate: Number(f.rate.replace(',', '.')) || 0,
  term: Math.max(1, Math.min(7, Math.round(Number(f.term) || 1))),
  extra: N(f.extra),
  own: N(f.own),
  car: f.car,
})

export function Car() {
  const { data, c, now, store, toast } = useApp()
  const P = data.plan
  const p = c.p
  const [f, setF] = useState<FormState>(() => toForm(p, !!P))
  const [dirty, setDirty] = useState(false)
  useEffect(() => {
    if (!dirty) setF(toForm(p, !!P))
  }, [P, dirty]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k: keyof FormState) => (v: string) => {
    setDirty(true)
    setF((o) => ({ ...o, [k]: v }))
  }
  const save = (form: FormState) => {
    const v = fromForm(form)
    if (D(v.date) <= startOfDay(now)) return toast('Дата покупки должна быть в будущем.')
    store.put('plan', 'main', { ...v, created: P?.created ?? ds(now) })
    setDirty(false)
    toast('План сохранён')
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    save(f)
  }
  const pickTrim = (car: string, price: number) => {
    const next = { ...f, car, price: num(price) }
    setF(next)
    setDirty(true)
    if (P) save(next)
    else {
      toast('Цена подставлена. Заполните план и сохраните.')
      document.getElementById('p-inc')?.focus()
    }
  }

  const M = loan(p, 'market')
  const G = loan(p, 'lgot')
  const mx = Math.max(M.pay, G.pay, 1)
  const stale = pricesStale(now)

  return (
    <section className="view">
      <div className="g2">
        <div className="stack">
          <h2>Мой план</h2>
          <form className="f" onSubmit={submit}>
            <MoneyField id="p-inc" label="Постоянный доход (оклад) в месяц, ₸" value={f.inc} onChange={set('inc')} />
            <MoneyField label="Прочие расходы в месяц, ₸" value={f.exp} onChange={set('exp')} />
            <MoneyField label="Уже накоплено, ₸" value={f.start} onChange={set('start')} />
            <label>
              Купить до
              <input type="date" value={f.date} onChange={(e) => set('date')(e.target.value)} />
            </label>
            <MoneyField label="Цена машины, ₸" value={f.price} onChange={set('price')} />
            <label>
              Взнос, %
              <input type="number" min={0} max={100} step="any" value={f.down} onChange={(e) => set('down')(e.target.value)} />
            </label>
            <label>
              Кредит
              <select value={f.prog} onChange={(e) => set('prog')(e.target.value)}>
                <option value="market">Обычный автокредит</option>
                <option value="lgot">Льготный под 4%</option>
              </select>
            </label>
            <label>
              Ставка обычного, %
              <input type="number" min={0} max={60} step="any" value={f.rate} onChange={(e) => set('rate')(e.target.value)} />
            </label>
            <label>
              Срок, лет
              <input type="number" min={1} max={7} step={1} value={f.term} onChange={(e) => set('term')(e.target.value)} />
            </label>
            <MoneyField label="Запас на страховку и оформление, ₸" value={f.extra} onChange={set('extra')} />
            <MoneyField label="Содержание в месяц, ₸" value={f.own} onChange={set('own')} />
            <div>
              <button className="go">Сохранить план</button>
            </div>
          </form>
          <p className="m">
            Прочие расходы это еда, жильё, транспорт, связь. Кредиты и рассрочки вносите в разделе «Бюджет», там же премии. Ставка 25%, запас 500 000 ₸ и содержание 80 000 ₸ стоят как прикидка
            <Src k="guess" />: замените их на предложение банка, страховой и ваш пробег.
          </p>
        </div>
        <div className="stack">
          <h2>Что получится</h2>
          <div className="stack">
            {(
              [
                ['Обычный автокредит', M],
                ['Льготный под 4%', G],
              ] as const
            ).map(([n, x]) => (
              <div className="cmp" key={n}>
                <div className="row">
                  <h3>{n}</h3>
                  <b>{x.fits ? T(x.pay) + ' в мес.' : 'Не проходит'}</b>
                </div>
                {x.fits ? (
                  <>
                    <div className="bar">
                      <i style={{ width: (x.pay / mx) * 100 + '%' }} />
                    </div>
                    <p className="m">
                      Взнос {T(x.down)}, кредит {T(x.body)}, ставка {x.rate}%, переплата {T(x.over)} <Src k="calc" />
                    </p>
                  </>
                ) : (
                  <p className="m">Машина дороже 15 млн ₸.</p>
                )}
              </div>
            ))}
            {p.inc ? (
              <p>
                Если купить к сроку ({ML(c.em)}), в месяц {c.free < 0 ? 'не хватит' : 'останется'} <b className={c.free < 0 ? 'red' : 'ok'}>{T(Math.abs(c.free))}</b>: оклад минус текущие платежи, прочие расходы, автокредит и содержание. Премии не учтены. Платёж с содержанием займут {Math.round(((c.L.pay + p.own) / p.inc) * 100)}% дохода.
              </p>
            ) : (
              <p>Укажите доход и расходы, и здесь появится остаток в месяц после покупки.</p>
            )}
            {p.prog === 'lgot' && !c.L.fits && <p className="red">Выбранная цена не подходит для программы 4%. Возьмите обычный кредит или комплектацию дешевле.</p>}
          </div>
          <h2>Сравнение машин</h2>
          <p className="m">
            Взнос {p.down}% плюс запас {T(p.extra)}, {p.prog === 'lgot' ? 'льготный кредит 4%' : 'кредит под ' + p.rate + '%'} на {p.term} лет. Остаток в месяц посчитан на {ML(c.em)}.
          </p>
          <p className={stale ? 'note warn' : 'm'}>
            Цены: {CARS_REGION}, проверены {F(D(CARS_CHECKED))}.{stale ? ' Прошло больше 60 дней: проверьте цену в салоне.' : ''}
          </p>
          <div>
            {CARS.map((m) => (
              <div key={m.id} style={{ marginBottom: 28 }}>
                <h3>{m.name}</h3>
                <p className="m">
                  {m.body}.{' '}
                  <a href={m.source} rel="noopener noreferrer" target="_blank">
                    Цены салона
                  </a>
                </p>
                {m.trims.map((t) => {
                  const x = loan({ ...p, price: t.price }, p.prog)
                  const g = loan({ ...p, price: t.price }, 'lgot')
                  const e = c.hit(c.f, x.down + p.extra)
                  const a = c.after(x, c.em)
                  return (
                    <button key={t.name} type="button" className="trim" aria-pressed={carById(p.car).id === m.id && p.price === t.price} onClick={() => pickTrim(m.id, t.price)}>
                      <span>{t.name}</span>
                      <span>{T(t.price)}</span>
                      <small>
                        {t.spec}.{' '}
                        {x.fits ? (
                          <>
                            Нужно {T(x.down + p.extra)}
                            {P ? ', соберёте: ' + (e ? ML(e) : 'дольше 10 лет') : ''}. Платёж {T(x.pay)}
                            {p.inc ? (
                              <>
                                , в месяц{' '}
                                <b className={a < 0 ? 'red' : 'ok'}>
                                  {a < 0 ? 'не хватит' : 'останется'} {T(Math.abs(a))}
                                </b>
                              </>
                            ) : null}
                            .
                          </>
                        ) : (
                          'Кредит под 4% не проходит: дороже 15 млн ₸.'
                        )}
                        {x.fits && p.prog === 'market' ? (g.fits ? ' Под 4% платёж ' + T(g.pay) + '.' : ' Под 4% не проходит.') : ''}
                      </small>
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
          <p className="m">
            {LGOT.note}{' '}
            <a href={LGOT.list} rel="noopener noreferrer" target="_blank">
              Перечень программы
            </a>
            ,{' '}
            <a href={LGOT.bank} rel="noopener noreferrer" target="_blank">
              условия Halyk
            </a>
            .
          </p>
        </div>
      </div>
    </section>
  )
}
