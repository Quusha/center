/** Шапка: синий знак, статусы на «Сегодня», дорога с машиной на денежных экранах. */
import { useApp } from '../app/context'
import { href, type RouteId } from '../app/routes'
import { D, days } from '../domain/dates'
import { F, KG, T, cap } from '../domain/format'
import { score } from '../domain/habits'
import { tiles, todayDone, todayHabits } from '../domain/attention'
import { PHD_STEPS, doneCount } from '../domain/goals'
import { nextStage } from '../domain/weight'
import { DEFAULT_PHD_SUBMIT } from '../domain/types'
import { carById } from '../features/car/cars'
import { SyncBadge } from './SyncBadge'

const ROAD: RouteId[] = ['money', 'ops', 'car', 'license']

export function Header({ route }: { route: RouteId }) {
  const { data, c, now, w } = useApp()
  const P = data.plan
  const road = ROAD.includes(route)
  let a = 'Ситуационный центр'
  let b = ''
  let s = ''
  if (road) {
    a = 'Путь к ' + carById(c.p.car).name.replace('Kia ', '')
    b = P ? `${T(c.saved)} из ${T(c.need)}` : 'Нужно ' + T(c.need)
    s = P
      ? c.left
        ? `Осталось ${T(c.left)}. До ${F(c.end)}: ${Math.max(0, days(c.now, c.end))} дн.`
        : 'Сумма на взнос собрана.'
      : 'Предварительно: K5 Classic, взнос 20% и запас на страховку. Заполните свои цифры, и план станет точным.'
  } else if (route === 'weight') {
    const body = data.body
    a = 'Вес'
    const st = body && w ? nextStage(body, w.cur) : null
    b = !body ? 'Цель ещё не задана' : st ? `До этапа ${st.n} осталось ${KG(Math.max(0, w!.cur - st.kg))}` : 'Цель достигнута'
    s = !body
      ? 'Заполните форму ниже: план проверит, что темп безопасный.'
      : st
        ? `Этап ${st.n} из ${st.total}: ${KG(st.kg)}. Итоговая цель ${KG(body.goal)} к ${F(D(body.date))}.`
        : `Цель ${KG(body.goal)}. Теперь задача удержать результат.`
  } else if (route === 'phd') {
    const n = days(c.now, D(data.settings?.phdSubmit || DEFAULT_PHD_SUBMIT))
    a = 'PhD в США'
    b = n > 0 ? `До первых заявок ${n} дн.` : 'Идёт цикл поступления'
    s = `Выполнено ${doneCount(PHD_STEPS, data.steps)} из ${PHD_STEPS.length} шагов.`
  } else if (route === 'habits') {
    const sc = score(data.habits, data.marks, 7, now)
    a = 'Дисциплина'
    b = sc ? `${sc.p}% за семь дней` : 'Начните с трёх привычек'
    s = sc ? `Выполнено ${sc.a} из ${sc.b}. За 28 дней: ${score(data.habits, data.marks, 28, now)?.p ?? 0}%.` : 'Маленькие и по расписанию.'
  } else if (route === 'more') {
    a = 'Ещё'
    b = 'Данные и настройки'
    s = 'Копия базы, импорт, тема, выход.'
  } else {
    const n = todayHabits(data, now).length
    b = n ? `Сегодня ${todayDone(data, now)} из ${n}` : 'Начнём с главного'
    s = cap(now.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }))
  }
  const pc = c.need ? Math.max(0, Math.min(1, c.saved / c.need)) : 1
  return (
    <header className="sign">
      <div className="w">
        <h1>
          <span>{a}</span>
          <SyncBadge />
        </h1>
        <p className="big">{b}</p>
        <p className="sub">{s}</p>
      </div>
      {route === 'today' && (
        <nav className="stat" aria-label="Статусы по направлениям">
          {tiles(data, c, now, w).map((x) => (
            <a key={x.to} href={href(x.to)}>
              {x.name}
              <b>{x.value}</b>
              <span>
                <i className={x.status[0]} aria-hidden="true" />
                {x.status[1]}
              </span>
            </a>
          ))}
        </nav>
      )}
      {road && <Road pc={pc} />}
    </header>
  )
}

function Road({ pc }: { pc: number }) {
  return (
    <div className="road" aria-hidden="true">
      <svg viewBox="0 0 1200 190" preserveAspectRatio="none">
        <path d="M0 105C150 45 260 95 400 62S680 20 820 70s260-25 380 5V190H0Z" fill="#3d7cc9" />
        <path d="M0 125c180-45 330 5 520-22s420 25 680-15V190H0Z" fill="#1f62b3" />
        <rect y="132" width="1200" height="58" fill="#262d37" />
        <rect y="132" width="1200" height="3" fill="#dfe6ee" />
        <path d="M0 166H1200" stroke="#fff" strokeWidth="3" strokeDasharray="46 34" />
      </svg>
      <div className="lane">
        <div>
          <span className="post" style={{ left: '25%' }}>25%</span>
          <span className="post" style={{ left: '50%' }}>50%</span>
          <span className="post" style={{ left: '75%' }}>75%</span>
          <span className="post end" style={{ left: '100%' }}>Взнос</span>
          <svg className="car" style={{ left: `calc((100% - 132px) * ${pc})` }} viewBox="0 0 264 84">
            <ellipse cx="132" cy="77" rx="122" ry="6" fill="#12171e" />
            <path d="M8 58c-2-14 4-21 18-25l34-9C82 9 104 5 130 6c28 1 46 10 66 24 28 3 48 8 54 17 4 7 3 13-1 17l-16 4H22C13 67 9 64 8 58Z" fill="#e5371f" />
            <path d="M8 58c70 6 160 5 243-4 1 5 0 8-2 10l-16 4H22C13 67 9 64 8 58Z" fill="#a92412" />
            <path d="M72 26c17-10 33-13 52-13v17H66ZM130 13c24 0 39 7 55 18l-55-1Z" fill="#17304f" />
            <path d="M127 32v28" stroke="#a92412" strokeWidth="2" />
            <path d="M226 38l20 6-15 3Z" fill="#fff6cf" />
            <path d="M12 42l18-5-2 7-17 3Z" fill="#ffb3a6" />
            <g fill="#12171e">
              <circle cx="58" cy="63" r="17" />
              <circle cx="205" cy="63" r="17" />
            </g>
            <g fill="#c8d0da">
              <circle cx="58" cy="63" r="10" />
              <circle cx="205" cy="63" r="10" />
            </g>
            <g fill="#4a5563">
              <circle cx="58" cy="63" r="4" />
              <circle cx="205" cy="63" r="4" />
            </g>
          </svg>
        </div>
      </div>
    </div>
  )
}
