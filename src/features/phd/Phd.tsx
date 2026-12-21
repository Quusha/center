/** PhD: шаги, программы со статусами и заметками, профиль, опорные даты, деньги и виза. */
import { useEffect, useState, type FormEvent } from 'react'
import { useApp } from '../../app/context'
import { D, ds, isDate } from '../../domain/dates'
import { F, FN, FY, ML } from '../../domain/format'
import { PHD_STEPS, loanAfterDeparture } from '../../domain/goals'
import { DEFAULT_PHD_DEPART, DEFAULT_PHD_SUBMIT } from '../../domain/types'
import { Check } from '../../ui/ui'
import catalog from '../../content/phd-programs.json'

interface Program {
  id: string
  school: string
  program: string
  group: string
  ielts: number
  about: string
  deadline: string
  greText: string
  english: string
  docs: string
  url: string
  englishKnown: boolean
  minGpa?: number
}
const PROGRAMS: Program[] = catalog.programs
const STATUSES: string[] = catalog.statuses

export function Phd() {
  const { data, c, now, store } = useApp()
  const u = data.profile
  const depart = data.settings?.phdDepart || DEFAULT_PHD_DEPART
  const known = PROGRAMS.filter((x) => x.englishKnown)
  const conflict = data.plan ? loanAfterDeparture(c.p.date, c.p.term, depart) : null
  const recheck = ds(now) >= catalog.recheck
  return (
    <section className="view">
      <div className="g2">
        <div className="stack">
          <h2>Путь к поступлению</h2>
          <p className="m">
            Сроки вузов взяты по последнему опубликованному циклу, проверены {F(D(catalog.checked))}.{' '}
            {recheck ? <b className="red">Пора сверить требования и сроки на сайтах программ.</b> : 'Осенью 2027 их надо сверить.'}
          </p>
          <div>
            {PHD_STEPS.map((x) => {
              const k = !!data.steps[x.id]?.done
              const late = D(x.date) < c.now
              return (
                <Check
                  key={x.id}
                  label={x.name}
                  checked={k}
                  onChange={(v) => store.put('steps', x.id, { done: v, date: ds(now) })}
                  right={<span className={k ? 'ok' : late ? 'red' : 'm'}>{k ? 'Готово' : (late ? 'просрочено, ' : '') + FY(D(x.date))}</span>}
                />
              )
            })}
          </div>
          <Anchors />
        </div>
        <div className="stack">
          <h2>Мой профиль</h2>
          <Profile />
          <p>
            {u?.ielts
              ? `Из ${known.length} программ с опубликованным минимумом английский проходит в ${known.filter((x) => u.ielts >= x.ielts).length}.${u.gpa && u.gpa < 3 ? ' GPA ниже 3,0 не проходит в UF и USU.' : ''}`
              : 'Начните с пробного IELTS: от него зависит весь список.'}
          </p>
          {conflict && (
            <p>
              <b className="red">Конфликт с машиной.</b> Покупка по плану: {ML(c.em)}. При сроке {c.p.term} лет автокредит останется примерно до {conflict} года, а отъезд {F(D(depart))}. Стипендии аспиранта на такой платёж может не хватить. Решите заранее: продать машину до отъезда, взять дешевле и на короткий срок или отложить покупку.
            </p>
          )}
        </div>
      </div>
      <h2 style={{ marginTop: 40 }}>Программы</h2>
      <p className="m">Деление на группы это оценка по требованиям, а не официальная статистика отбора.</p>
      <div>
        {catalog.groups
          .flatMap((g) => PROGRAMS.filter((x) => x.group === g))
          .map((x) => (
            <ProgramCard key={x.id} x={x} />
          ))}
      </div>
      <h2 style={{ margin: '36px 0 16px' }}>Деньги и виза</h2>
      <div className="pt">
        <p>
          <b>Финансирование от вуза.</b> Основной путь: ассистентство (TA или RA), при котором вуз обычно закрывает обучение и платит стипендию. Без финансирования соглашаться не стоит. UF и USU решают о деньгах отдельно от зачисления, поэтому спрашивайте прямо.
        </p>
        <p>
          <b>«Болашак».</b> Для PhD нужны{' '}
          <a href="https://bolashak.gov.kz/ru/pretendentu/pravila" rel="noopener noreferrer" target="_blank">
            безусловное приглашение вуза из списка и КАЗТЕСТ или Qazaq Resmi Test от B1
          </a>
          . В 2026 году приём шёл{' '}
          <a href="https://postupi.kz/news/fakty-i-sobytiya/stipendiya-bolashak-trebovaniya-dokumenty-usloviya" rel="noopener noreferrer" target="_blank">
            с 16 марта по 16 октября, на докторантуру дали 50 мест
          </a>
          . Проверьте, что нужный вуз и специальность есть в списке 2028 года.
        </p>
        <p>
          <b>Fulbright.</b> Программа для граждан Казахстана оплачивает{' '}
          <a href="https://www2.fundsforngos.org/leadership/rfas-fulbright-foreign-student-program-kazakhstan/" rel="noopener noreferrer" target="_blank">
            магистратуру
          </a>
          , а не PhD. Для этой цели не подходит.
        </p>
        <p>
          <b>Виза F-1.</b> По данным на декабрь 2026{' '}
          <a href="https://www.studyu.org/en/blog-f1-student-visa-usa" rel="noopener noreferrer" target="_blank">
            Казахстана нет в списке ограничений на въезд, виза выдаётся на 60 месяцев
          </a>
          . Правило о пределе в четыре года{' '}
          <a href="https://www.consultils.com/post/federal-court-vacates-dhs-f-1-visa-rule-duration-of-status-protections-remain-in-place" rel="noopener noreferrer" target="_blank">
            суд отменил 16 ноября 2026
          </a>
          . Политика меняется быстро, перепроверьте весной 2028.
        </p>
      </div>
    </section>
  )
}

function Profile() {
  const { data, store, toast } = useApp()
  const u = data.profile
  const [f, setF] = useState({ ielts: '', gpa: '', pubs: '', gre: '0' })
  const [dirty, setDirty] = useState(false)
  useEffect(() => {
    if (!dirty)
      setF({
        ielts: u?.ielts ? String(u.ielts).replace('.', ',') : '',
        gpa: u?.gpa ? String(u.gpa).replace('.', ',') : '',
        pubs: u?.pubs ? String(u.pubs) : '',
        gre: u?.gre ? '1' : '0',
      })
  }, [u, dirty])
  const set = (k: keyof typeof f) => (v: string) => {
    setDirty(true)
    setF((o) => ({ ...o, [k]: v }))
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const i = FN(f.ielts)
    const g = FN(f.gpa)
    if (i > 9) return toast('IELTS бывает от 0 до 9.')
    if (g > 4) return toast('GPA укажите по шкале до 4,0.')
    store.put('phd', 'profile', { ielts: i, gpa: g, pubs: Number(f.pubs) || 0, gre: f.gre === '1' })
    setDirty(false)
    toast('Профиль сохранён')
  }
  return (
    <form className="f" onSubmit={submit}>
      <label>
        IELTS Academic
        <input inputMode="decimal" placeholder="Ещё не сдавал" value={f.ielts} onChange={(e) => set('ielts')(e.target.value)} />
      </label>
      <label>
        GPA магистратуры, из 4,0
        <input inputMode="decimal" value={f.gpa} onChange={(e) => set('gpa')(e.target.value)} />
      </label>
      <label>
        Опубликованные статьи
        <input type="number" min={0} max={99} value={f.pubs} onChange={(e) => set('pubs')(e.target.value)} />
      </label>
      <label>
        GRE
        <select value={f.gre} onChange={(e) => set('gre')(e.target.value)}>
          <option value="0">Не сдавал</option>
          <option value="1">Сдан</option>
        </select>
      </label>
      <div>
        <button className="go">Сохранить профиль</button>
      </div>
    </form>
  )
}

/** Опорные даты цели: подача и отъезд (ТЗ, раздел 8) */
function Anchors() {
  const { data, store, toast } = useApp()
  const s = data.settings
  const [f, setF] = useState({ submit: '', depart: '' })
  useEffect(() => setF({ submit: s?.phdSubmit || DEFAULT_PHD_SUBMIT, depart: s?.phdDepart || DEFAULT_PHD_DEPART }), [s?.phdSubmit, s?.phdDepart])
  const save = (e: FormEvent) => {
    e.preventDefault()
    if (!isDate(f.submit) || !isDate(f.depart)) return toast('Укажите обе даты.')
    if (f.depart <= f.submit) return toast('Отъезд должен быть позже подачи.')
    store.put('settings', 'main', { schemaVersion: 1, phdSubmit: f.submit, phdDepart: f.depart })
    toast('Даты сохранены')
  }
  return (
    <>
      <h3>Опорные даты</h3>
      <form className="f" onSubmit={save}>
        <label>
          Первые заявки
          <input type="date" value={f.submit} onChange={(e) => setF({ ...f, submit: e.target.value })} />
        </label>
        <label>
          Отъезд
          <input type="date" value={f.depart} onChange={(e) => setF({ ...f, depart: e.target.value })} />
        </label>
        <div>
          <button className="go">Сохранить даты</button>
        </div>
      </form>
    </>
  )
}

function ProgramCard({ x }: { x: Program }) {
  const { data, store, toast } = useApp()
  const v = data.phd[x.id]
  const u = data.profile
  const [note, setNote] = useState(v?.note ?? '')
  const [focus, setFocus] = useState(false)
  useEffect(() => {
    if (!focus) setNote(v?.note ?? '')
  }, [v?.note, focus])
  const save = (patch: { status?: number; note?: string }) => {
    store.put('phd', x.id, { status: v?.status ?? 0, note: v?.note ?? '', ...patch })
    toast('Сохранено')
  }
  return (
    <div className="pg">
      <h3>{x.school}</h3>
      <p>
        {x.program}. <b>{x.group}</b>
      </p>
      <p className="m">{x.about}</p>
      <dl>
        <div>
          <dt>Срок по последнему циклу</dt>
          <dd>{x.deadline}</dd>
        </div>
        <div>
          <dt>GRE</dt>
          <dd>{x.greText}</dd>
        </div>
        <div>
          <dt>Английский</dt>
          <dd>
            {x.english}
            {u?.ielts && x.englishKnown ? (u.ielts >= x.ielts ? <span className="ok"> проходите</span> : <span className="red"> пока не хватает</span>) : null}
          </dd>
        </div>
        <div>
          <dt>Документы</dt>
          <dd>{x.docs}</dd>
        </div>
      </dl>
      <a href={x.url} rel="noopener noreferrer" target="_blank">
        Страница программы
      </a>
      <div className="f">
        <label>
          Статус
          <select value={v?.status ?? 0} onChange={(e) => save({ status: Number(e.target.value) })}>
            {STATUSES.map((z, i) => (
              <option key={i} value={i}>
                {z}
              </option>
            ))}
          </select>
        </label>
        <label>
          Профессора и заметки
          <input
            maxLength={300}
            value={note}
            onFocus={() => setFocus(true)}
            onChange={(e) => setNote(e.target.value)}
            onBlur={() => {
              setFocus(false)
              if (note.trim() !== (v?.note ?? '')) save({ note: note.trim() })
            }}
          />
        </label>
      </div>
    </div>
  )
}
