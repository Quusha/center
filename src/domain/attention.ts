/**
 * «Требует внимания» и плитки статусов. Логика из эталона,
 * но пунктов не больше семи и самое срочное первым (ТЗ, раздел 8).
 */
import { D, days, ds, monday, startOfDay, wd } from './dates'
import { F, FS, KG, ML, T } from './format'
import { dueLicense, hours, HS, LICENSE_STEPS, nextLicense, nextPhd, PHD_STEPS, doneCount } from './goals'
import { missed, on, did, score } from './habits'
import { dailyLimit, type Calc } from './money'
import type { AppData } from './state'
import { DEFAULT_PHD_SUBMIT } from './types'
import { wt, type StatusPair, type WeightView } from './weight'

export type RouteId = 'today' | 'money' | 'ops' | 'car' | 'license' | 'phd' | 'weight' | 'habits' | 'more'

export interface Attention {
  title: string
  text: string
  /** часть текста, которую выделить красным */
  alert?: string
  link?: { to: RouteId; label: string }
  urgent?: boolean
}

export const MAX_ATTENTION = 7
export const BACKUP_DAYS = 30

export function attention(d: AppData, c: Calc, nowIn: Date): Attention[] {
  const now = startOfDay(nowIn)
  const P = d.plan
  const p = c.p
  const nx: Attention[] = []
  if (!P) nx.push({ title: 'Заполните план: доход, расходы, накопления', text: 'Займёт минуту.', link: { to: 'car', label: 'Открыть план' } })

  const s = nextLicense(d.steps)
  if (s) {
    const due = dueLicense(s.before, c.end)
    const n = days(now, due)
    nx.push(
      n < 0
        ? { title: s.name, text: '', alert: `По плану нужно было до ${F(due)}. Каждая неделя задержки отнимает практику перед покупкой.`, urgent: true }
        : { title: s.name, text: `Крайний срок ${F(due)}, осталось ${n} дн.`, urgent: n < 14 },
    )
  }
  if (P) {
    if (!d.pays.length && p.exp)
      nx.push({ title: 'Разбейте расходы на платежи', text: `Сейчас ${T(p.exp)} считаются постоянными. Внесите платежи с уменьшением, и прогноз станет точнее.`, link: { to: 'money', label: 'Добавить' } })
    if (!p.exp) nx.push({ title: 'Укажите прочие расходы', text: 'Еда, жильё и транспорт сейчас равны нулю, поэтому прогноз завышен.', link: { to: 'car', label: 'Заполнить' } })
    if (c.will < c.need)
      nx.push({ title: `К сроку не хватит ${T(c.need - c.will)}`, text: 'Помогут меньший взнос, машина дешевле, премии или другая дата.', link: { to: 'car', label: 'Сравнить машины' } })
    if (p.inc && c.free < 0) {
      const o = c.okm(c.L)
      nx.push({
        title: 'Платёж по кредиту пока не помещается в бюджет',
        alert: `В месяц покупки не хватит ${T(-c.free)}.`,
        text: o ? `Поместится с ${ML(o)}, когда уменьшатся текущие платежи.` : 'При этих условиях не поместится и позже: нужен больший взнос или доход.',
      })
    }
    const lt = d.tx.length ? Math.max(...d.tx.map((t) => +D(t.date))) : 0
    if (!lt || days(new Date(lt), now) >= 3)
      nx.push({ title: lt ? 'Внесите операции за последние дни' : 'Запишите первую операцию', text: 'Без свежих записей дневной лимит неточный.', link: { to: 'ops', label: 'Записать' } })
    if (!c.left) nx.push({ title: 'Взнос собран: сравните предложения банков', text: 'Смотрите на ГЭСВ и полную переплату, а не только на ставку.' })
  }
  if (d.steps.card?.done && hours(d.drives, 's') < HS)
    nx.push({ title: 'Наберите практику до покупки', text: `Самостоятельно пройдено ${hours(d.drives, 's')} из ${HS} ч.` })

  const ph = nextPhd(d.steps)
  if (ph) {
    const n = days(now, D(ph.date))
    if (n < 45)
      nx.splice(1, 0, {
        title: 'PhD: ' + ph.name,
        alert: n < 0 ? `Срок был ${F(D(ph.date))}.` : undefined,
        text: n < 0 ? '' : `До ${F(D(ph.date))}, осталось ${n} дн.`,
        link: { to: 'phd', label: 'Открыть план' },
        urgent: n < 0,
      })
  }

  const last = d.settings?.lastExport
  if (d.plan && (!last || days(D(last), now) >= BACKUP_DAYS))
    nx.push({ title: 'Сделайте резервную копию', text: last ? `Последняя копия ${F(D(last))}.` : 'Копий ещё не было. Один файл, минута.', link: { to: 'more', label: 'Скачать копию' } })

  const ny: Attention[] = []
  const w = wt(d.weights, d.body, now)
  if (!d.habits.length) ny.push({ title: 'Выберите первые три привычки', text: '', link: { to: 'habits', label: 'Открыть готовые варианты' } })
  if (!d.body) ny.push({ title: 'Задайте цель по весу', text: 'Рост, текущий вес и цель.', link: { to: 'weight', label: 'Заполнить' } })
  else if (w && w.rate !== null && w.rate > 1)
    ny.push({ title: 'Вес уходит быстрее 1 кг в неделю', text: '', alert: 'Сбавьте темп. Если вы этого не планировали или плохо себя чувствуете, обратитесь к врачу.', urgent: true })
  else if (w && (w.old === null || w.old >= 8))
    ny.push({ title: 'Пора взвеситься', text: w.old === null ? 'Измерений пока нет.' : `Последнее измерение ${w.old} дн. назад.` })
  const ms = d.habits
    .map((h) => [h, missed(h, d.marks, now)] as const)
    .filter((x) => x[1])
    .sort((a, b) => b[1] - a[1])[0]
  if (ms)
    ny.push({
      title: ms[1] > 1 ? `«${ms[0].name}»: пропусков подряд ${ms[1]}` : `Вернитесь к «${ms[0].name}»`,
      text: ms[0].min ? 'Сегодня достаточно минимума: ' + ms[0].min + '.' : 'Сделайте сегодня самую короткую версию.',
    })
  const sm = ds(monday(now))
  if (wd(now) === 6 && !d.reviews[sm]) ny.push({ title: 'Проведите разбор недели', text: 'Форма ниже, десять минут.' })

  const all = [...ny.slice(0, 3), ...nx]
  // стабильная сортировка: срочное первым, порядок внутри групп сохраняется
  return all
    .map((x, i) => [x, i] as const)
    .sort((a, b) => Number(!!b[0].urgent) - Number(!!a[0].urgent) || a[1] - b[1])
    .map((x) => x[0])
    .slice(0, MAX_ATTENTION)
}

export interface Tile {
  to: RouteId
  name: string
  value: string
  status: StatusPair
}

export function tiles(d: AppData, c: Calc, nowIn: Date, w: WeightView | null): Tile[] {
  const t = startOfDay(nowIn)
  const P = d.plan
  const sc = score(d.habits, d.marks, 7, t)
  const ls = nextLicense(d.steps)
  const ld = ls ? days(c.now, dueLicense(ls.before, c.end)) : 0
  const pc = c.need ? Math.min(100, Math.floor((c.saved / c.need) * 100)) : 100
  const submit = d.settings?.phdSubmit || DEFAULT_PHD_SUBMIT
  const toSubmit = days(t, D(submit))
  const px = nextPhd(d.steps)
  const pn = px ? days(t, D(px.date)) : 0
  return [
    {
      to: 'money',
      name: 'Деньги',
      value: P ? T(dailyLimit(c)) + ' в день' : 'Нет плана',
      status: !P ? ['n', 'заполните доход'] : c.can > 0 ? ['g', 'в пределах плана'] : ['r', 'лимит месяца исчерпан'],
    },
    {
      to: 'car',
      name: 'Машина',
      value: P ? pc + '% взноса' : 'Нет плана',
      status: !P
        ? ['n', 'выберите машину']
        : !c.left
          ? ['g', 'взнос собран']
          : c.eta && c.eta <= c.em
            ? ['g', 'успеваете к сроку']
            : ['y', c.eta ? 'взнос: ' + ML(c.eta) : 'срок не определён'],
    },
    {
      to: 'phd',
      name: 'PhD',
      value: toSubmit > 0 ? Math.round(toSubmit / 30.44) + ' мес. до подачи' : doneCount(PHD_STEPS, d.steps) + ' из ' + PHD_STEPS.length,
      status: !px ? ['g', 'все шаги пройдены'] : pn < 0 ? ['r', 'срок шага прошёл'] : [pn < 14 ? 'y' : 'g', 'шаг до ' + FS(D(px.date))],
    },
    {
      to: 'license',
      name: 'Права',
      value: doneCount(LICENSE_STEPS, d.steps) + ' из ' + LICENSE_STEPS.length,
      status: !ls ? ['g', 'удостоверение получено'] : ld < 0 ? ['r', 'срок шага прошёл'] : [ld < 14 ? 'y' : 'g', 'шаг до ' + FS(dueLicense(ls.before, c.end))],
    },
    { to: 'weight', name: 'Вес', value: w ? KG(w.cur) : 'Нет данных', status: w ? w.s : ['n', 'задайте цель'] },
    {
      to: 'habits',
      name: 'Дисциплина',
      value: sc ? sc.p + '%' : 'Нет данных',
      status: sc
        ? sc.p >= 80
          ? ['g', 'за семь дней']
          : sc.p >= 50
            ? ['y', 'за семь дней, цель 80%']
            : ['r', 'за семь дней, цель 80%']
        : ['n', d.habits.length ? 'отметьте первый день' : 'добавьте привычки'],
    },
  ]
}

/** Сегодняшние привычки по расписанию */
export const todayHabits = (d: AppData, now: Date) => d.habits.filter((h) => on(h, startOfDay(now)))
export const todayDone = (d: AppData, now: Date) => todayHabits(d, now).filter((h) => did(d.marks, h, startOfDay(now))).length
