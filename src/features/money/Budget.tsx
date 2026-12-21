/** Бюджет по месяцам: платежи с уменьшением, доходы сверх оклада, прогноз на 12-36 месяцев. */
import { useState, type FormEvent } from 'react'
import { useApp } from '../../app/context'
import { am, isMonth, md } from '../../domain/dates'
import { F, ML, N, T, num } from '../../domain/format'
import { dailyLimit, payAt, payM } from '../../domain/money'
import type { Extra, Pay } from '../../domain/types'
import { Go, MoneyField, Src } from '../../ui/ui'
import { newId } from '../../data/id'

export function Budget() {
  const { data, c } = useApp()
  const P = data.plan
  const n = Math.min(36, Math.max(12, md(c.cm, c.em) + 1))
  const [len, setLen] = useState(0)
  const rows = c.f.slice(0, len || n)
  return (
    <section className="view">
      {P ? (
        <div className="nums">
          <div>
            <b className={c.will < c.need ? 'red' : ''}>{T(c.will)}</b>
            <small>соберётся к {F(c.end)} по прогнозу <Src k="calc" /></small>
          </div>
          <div>
            <b>{T(c.put)}</b>
            <small>отложить в этом месяце <Src k="calc" /></small>
          </div>
          <div>
            <b className={c.can <= 0 ? 'red' : ''}>{T(dailyLimit(c))}</b>
            <small>{c.can > 0 ? `можно тратить в день до конца месяца, ${c.dl} дн.` : 'на траты в этом месяце денег по плану не осталось'}</small>
          </div>
          <div>
            <b className={!c.eta || c.eta > c.em ? 'red' : ''}>{c.eta ? ML(c.eta) : 'Дольше 10 лет'}</b>
            <small>
              взнос будет собран{c.etaA && c.etaA !== c.eta ? ', с возможными доходами: ' + ML(c.etaA) : ''}
            </small>
          </div>
        </div>
      ) : (
        <p className="note" style={{ marginBottom: 32 }}>
          Сначала заполните план: доход, расходы и накопления. <Go to="car">Открыть план</Go>
        </p>
      )}
      <div className="g2">
        <Pays />
        <Extras />
      </div>
      <div className="stack" style={{ marginTop: 36 }}>
        <h2>Прогноз по месяцам</h2>
        <p>
          {P ? (
            <>
              К {F(c.end)} соберётся <b className={c.will < c.need ? 'red' : 'ok'}>{T(c.will)}</b> из {T(c.need)}. С возможными доходами: <b>{T(c.at(c.fa, c.em))}</b>.
            </>
          ) : (
            'Сначала заполните план в разделе «Машина».'
          )}
        </p>
        <div className="btns" role="group" aria-label="Горизонт прогноза">
          {[12, 24, 36].map((k) => (
            <button key={k} aria-pressed={(len || n) === k} onClick={() => setLen(k)}>
              {k} мес.
            </button>
          ))}
        </div>
        <table className="mt">
          <thead>
            <tr>
              <th>Месяц</th>
              <th>Доход</th>
              <th>Платежи</th>
              <th>Прочие расходы</th>
              <th>Свободно</th>
              <th>Накоплено</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((x) => (
              <tr key={x.m} className={x.m === c.em ? 't' : ''}>
                <td>
                  {ML(x.m)}
                  {x.m === c.em ? ', покупка' : ''}
                </td>
                <td data-l="Доход">
                  {T(x.inc)}
                  {x.may ? (
                    <>
                      <br />
                      <small>и возможно {T(x.may)}</small>
                    </>
                  ) : null}
                </td>
                <td data-l="Платежи">{T(x.py)}</td>
                <td data-l="Прочие расходы">{T(x.ex)}</td>
                <td data-l="Свободно" className={x.fre < 0 ? 'red' : ''}>
                  {T(x.fre)}
                </td>
                <td data-l="Накоплено">{T(x.c)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="m">
          Прогноз считает, что всё свободное вы откладываете на взнос. В основной прогноз входят только доходы «точно будет». В текущем месяце доход и расходы берутся по большему из планового и фактического.
        </p>
      </div>
    </section>
  )
}

function Pays() {
  const { data, c, store, toast, removeWithUndo } = useApp()
  const P = data.plan
  const [edit, setEdit] = useState<Pay | null>(null)
  const [f, setF] = useState({ name: '', sum: '', step: '', last: '', cut: true })
  const end = () => {
    setEdit(null)
    setF({ name: '', sum: '', step: '', last: '', cut: !data.pays.length })
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const a = N(f.sum)
    const l = f.last.trim()
    if (!a) return toast('Введите сумму платежа.')
    if (l && (!isMonth(l) || l < c.cm)) return toast('Последний платёж: месяц не раньше текущего, например ' + am(c.cm, 5) + '.')
    const cut = !edit && f.cut && P?.exp ? Math.min(P.exp, a) : 0
    // При правке сумма относится к текущему месяцу: график отсчитывается от него
    store.put('pays', edit?.id ?? newId(), { name: f.name.trim(), amount: a, step: N(f.step), last: l, from: c.cm })
    if (cut && P) store.put('plan', 'main', { exp: P.exp - cut })
    toast(cut ? `Платёж добавлен, прочие расходы теперь ${T(P!.exp - cut)}` : 'Платёж сохранён')
    end()
  }
  const startEdit = (y: Pay) => {
    setEdit(y)
    setF({ name: y.name, sum: num(payAt(y, c.cm)), step: y.step ? num(y.step) : '', last: y.last, cut: false })
  }
  return (
    <div className="stack">
      <h2>Платежи, которые уменьшаются</h2>
      <p className="m">Кредиты и рассрочки. Укажите, на сколько платёж падает каждый месяц, или месяц последнего платежа, или и то и другое.</p>
      <div>
        {data.pays.map((y) => (
          <div className="tx" key={y.id}>
            <div>
              {y.name}
              <br />
              <small>{[y.step ? 'каждый месяц меньше на ' + T(y.step) : '', y.last ? 'последний: ' + ML(y.last) : ''].filter(Boolean).join(', ') || 'без изменений'}</small>
            </div>
            <span className="a">{T(payAt(y, c.cm))}</span>
            <button onClick={() => startEdit(y)} aria-label={'Изменить: ' + y.name}>
              Изменить
            </button>
          </div>
        ))}
        {data.pays.length > 0 && (
          <p>
            <b>Всего сейчас {T(payM(data.pays, c.cm))}</b>, к сроку покупки {T(payM(data.pays, c.em))}
          </p>
        )}
      </div>
      <form className="f" onSubmit={submit}>
        <label>
          Название
          <input maxLength={60} required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </label>
        <MoneyField label="Платёж в этом месяце, ₸" required value={f.sum} onChange={(v) => setF({ ...f, sum: v })} />
        <MoneyField label="Уменьшается в месяц на, ₸" value={f.step} onChange={(v) => setF({ ...f, step: v })} />
        <label>
          Последний платёж
          <input type="month" min={c.cm} value={f.last} onChange={(e) => setF({ ...f, last: e.target.value })} />
        </label>
        {!edit && !!P?.exp && (
          <label className="ck">
            <input type="checkbox" checked={f.cut} onChange={(e) => setF({ ...f, cut: e.target.checked })} />
            <span>Эта сумма уже внутри моих {T(P.exp)} прочих расходов: вычесть её оттуда</span>
          </label>
        )}
        <div className="btns full">
          <button className="go">{edit ? 'Сохранить' : 'Добавить платёж'}</button>
          {edit && (
            <>
              <button type="button" onClick={end}>
                Отмена
              </button>
              <button
                type="button"
                onClick={() => {
                  removeWithUndo('pays', edit.id, 'Платёж удалён')
                  end()
                }}
              >
                Удалить
              </button>
            </>
          )}
        </div>
      </form>
    </div>
  )
}

function Extras() {
  const { data, c, store, toast, removeWithUndo } = useApp()
  const [edit, setEdit] = useState<Extra | null>(null)
  const blank = { name: '', sum: '', month: '', rep: '0', sure: 'y' }
  const [f, setF] = useState(blank)
  const end = () => {
    setEdit(null)
    setF(blank)
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const a = N(f.sum)
    const m = f.month.trim() || c.cm
    if (!a) return toast('Введите сумму дохода.')
    if (!isMonth(m)) return toast('Укажите месяц, например ' + am(c.cm, 2) + '.')
    store.put('extras', edit?.id ?? newId(), { name: f.name.trim(), amount: a, month: m, rep: Number(f.rep) as 0 | 1 | 3, sure: f.sure === 'y' })
    toast('Доход сохранён')
    end()
  }
  return (
    <div className="stack">
      <h2>Доходы сверх оклада</h2>
      <p className="m">Премии, поощрения, подработка. «Возможные» в основной прогноз не входят, чтобы план не держался на них.</p>
      <div>
        {[...data.extras]
          .sort((a, b) => a.month.localeCompare(b.month))
          .map((x) => (
            <div className="tx" key={x.id}>
              <div>
                {x.name}
                <br />
                <small>
                  {x.rep ? (x.rep === 1 ? 'каждый месяц' : 'раз в квартал') + ', начало: ' + ML(x.month) : ML(x.month)}, {x.sure ? 'точно' : 'возможно'}
                </small>
              </div>
              <span className="a">{T(x.amount)}</span>
              <button
                onClick={() => {
                  setEdit(x)
                  setF({ name: x.name, sum: num(x.amount), month: x.month, rep: String(x.rep), sure: x.sure ? 'y' : 'n' })
                }}
                aria-label={'Изменить: ' + x.name}
              >
                Изменить
              </button>
            </div>
          ))}
      </div>
      <form className="f" onSubmit={submit}>
        <label>
          Название
          <input maxLength={60} required placeholder="Премия" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </label>
        <MoneyField label="Сумма на руки, ₸" required value={f.sum} onChange={(v) => setF({ ...f, sum: v })} />
        <label>
          Месяц
          <input type="month" value={f.month} onChange={(e) => setF({ ...f, month: e.target.value })} />
        </label>
        <label>
          Повтор
          <select value={f.rep} onChange={(e) => setF({ ...f, rep: e.target.value })}>
            <option value="0">Один раз</option>
            <option value="1">Каждый месяц</option>
            <option value="3">Раз в квартал</option>
          </select>
        </label>
        <label>
          Уверенность
          <select value={f.sure} onChange={(e) => setF({ ...f, sure: e.target.value })}>
            <option value="y">Точно будет</option>
            <option value="n">Возможно</option>
          </select>
        </label>
        <div className="btns full">
          <button className="go">{edit ? 'Сохранить' : 'Добавить доход'}</button>
          {edit && (
            <>
              <button type="button" onClick={end}>
                Отмена
              </button>
              <button
                type="button"
                onClick={() => {
                  removeWithUndo('extras', edit.id, 'Доход удалён')
                  end()
                }}
              >
                Удалить
              </button>
            </>
          )}
        </div>
      </form>
    </div>
  )
}
