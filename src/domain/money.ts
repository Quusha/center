/**
 * Деньги и автокредит. Формулы перенесены из эталона без изменений
 * (ТЗ, раздел 7): ann, loan, payAt, exAt, calc.
 */
import { D, am, days, daysInMonth, md, mk, startOfDay, type MonthStr } from './dates'
import type { Extra, Pay, Plan, Prog, Tx } from './types'

export const DEFAULT_PLAN: Plan = {
  car: 'k5',
  inc: 0,
  exp: 0,
  start: 0,
  date: '2027-06-30',
  price: 11990000,
  down: 20,
  prog: 'market',
  rate: 25,
  term: 7,
  extra: 500000,
  own: 80000,
}

export const LGOT_RATE = 4
export const LGOT_MAX_PRICE = 15e6
export const LGOT_MAX_BODY = 1e7

/** Аннуитет: s × m / (1 − (1 + m)^(−n)), m = ставка / 1200. При нулевой ставке s / n. */
export const ann = (s: number, r: number, y: number): number => {
  const m = r / 1200
  const n = y * 12
  return s <= 0 ? 0 : m ? (s * m) / (1 - (1 + m) ** -n) : s / n
}

export interface Loan {
  down: number
  body: number
  rate: number
  pay: number
  over: number
  fits: boolean
}

type LoanInput = Pick<Plan, 'price' | 'down' | 'rate' | 'term'>

export const loan = (p: LoanInput, prog: Prog): Loan => {
  const L = prog === 'lgot'
  const down = Math.min(
    p.price,
    L ? Math.max((p.price * Math.max(20, p.down)) / 100, p.price - LGOT_MAX_BODY) : (p.price * p.down) / 100,
  )
  const body = p.price - down
  const rate = L ? LGOT_RATE : p.rate
  const pay = ann(body, rate, p.term)
  return { down, body, rate, pay, over: pay * p.term * 12 - body, fits: !L || p.price <= LGOT_MAX_PRICE }
}

/** Копилка операции: без поля это машина */
export const fundOf = (t: Pick<Tx, 'fund'>): string => t.fund || 'car'

/** Сумма отложенного минус взятого (по умолчанию только копилка машины) */
export const net = (a: Tx[], fund: string | null = 'car'): number =>
  a.reduce((s, t) => {
    if (fund !== null && fundOf(t) !== fund) return s
    return s + (t.type === 'save' ? t.amount : t.type === 'take' ? -t.amount : 0)
  }, 0)

export const sumType = (a: Tx[], k: Tx['type']): number =>
  a.filter((t) => t.type === k).reduce((s, t) => s + t.amount, 0)

/** Платёж по графику: max(0, amount − step × месяцев от from). До from и после last ноль. */
export const payAt = (y: Pick<Pay, 'from' | 'last' | 'amount' | 'step'>, m: MonthStr): number =>
  md(y.from, m) < 0 || (y.last && md(m, y.last) < 0) ? 0 : Math.max(0, y.amount - (y.step || 0) * md(y.from, m))

export const payM = (pays: Pay[], m: MonthStr): number => pays.reduce((a, y) => a + payAt(y, m), 0)

export const exAt = (x: Pick<Extra, 'month' | 'rep' | 'amount'>, m: MonthStr): number => {
  const n = md(x.month, m)
  return n === 0 || (n > 0 && x.rep && n % x.rep === 0) ? x.amount : 0
}

export const exM = (exs: Extra[], m: MonthStr, all: boolean): number =>
  exs.reduce((a, x) => a + (all || x.sure ? exAt(x, m) : 0), 0)

export interface ForecastRow {
  m: MonthStr
  inc: number
  py: number
  ex: number
  fre: number
  c: number
  may: number
}

export interface MoneyState {
  plan: Plan | null
  tx: Tx[]
  pays: Pay[]
  extras: Extra[]
}

export interface Calc {
  p: Plan
  hasPlan: boolean
  now: Date
  cm: MonthStr
  em: MonthStr
  L: Loan
  need: number
  saved: number
  left: number
  end: Date
  per: number
  put: number
  can: number
  dl: number
  f: ForecastRow[]
  fa: ForecastRow[]
  hit: (a: ForecastRow[], n: number) => MonthStr | undefined
  at: (a: ForecastRow[], m: MonthStr) => number
  after: (x: Loan, m: MonthStr) => number
  okm: (x: Loan) => MonthStr | undefined
  eta: MonthStr | undefined
  etaA: MonthStr | undefined
  will: number
  free: number
}

export const HORIZON = 120

/** Главный расчёт плана. `now` передаётся явно, чтобы тесты не зависели от часов. */
export function calc(s: MoneyState, nowIn: Date): Calc {
  const P = s.plan
  const p: Plan = { ...DEFAULT_PLAN, ...(P ?? {}) }
  const { tx, pays, extras } = s
  const now = startOfDay(nowIn)
  const cm = mk(now)
  const L = loan(p, p.prog)
  const need = L.down + p.extra
  const saved = p.start + net(tx)
  const left = Math.max(0, need - saved)
  const end = D(p.date)
  const em = mk(end)
  const ms = D(cm + '-01')
  const cr = P?.created ? D(P.created) : now
  const from = cr > ms ? cr : ms
  const dim = daysInMonth(now)
  const fr = (dim - from.getDate() + 1) / dim
  const mt = tx.filter((t) => D(t.date) >= from && D(t.date) <= now)
  const life = mt
    .filter((t) => t.type === 'out' && !(pays.length && t.cat === 'Кредиты'))
    .reduce((a, t) => a + t.amount, 0)

  const fc = (all: boolean): ForecastRow[] => {
    let c = saved
    return Array.from({ length: HORIZON + 1 }, (_, i) => {
      const m = am(cm, i)
      const f = i ? 1 : fr
      const act = i ? 0 : sumType(mt, 'in')
      const inc = Math.max(p.inc * f + exM(extras, m, all), act)
      const py = payM(pays, m) * f
      const ex = i ? p.exp : Math.max(p.exp * f, life)
      const fre = inc - py - ex
      c = Math.max(0, c + fre - (i ? 0 : net(mt)))
      return { m, inc, py, ex, fre, c, may: exM(extras, m, true) - exM(extras, m, false) }
    })
  }
  const f = fc(false)
  const fa = fc(true)
  const hit = (a: ForecastRow[], n: number) => (saved >= n ? cm : a.find((x) => x.c >= n)?.m)
  const at = (a: ForecastRow[], m: MonthStr) => (md(cm, m) < 0 ? saved : a[Math.min(HORIZON, md(cm, m))]!.c)

  const mon = Math.max(1, days(from, end) / 30.44)
  const per = Math.max(0, need - (p.start + net(tx.filter((t) => D(t.date) < from)))) / mon
  const f0 = f[0]!
  const put = Math.min(per * fr, Math.max(0, f0.inc - f0.py - p.exp * fr))
  const can = f0.inc - f0.py - put - life
  const dl = dim - now.getDate() + 1

  const after = (x: Loan, m: MonthStr) => p.inc - p.exp - payM(pays, m) - x.pay - p.own
  const okm = (x: Loan) => {
    for (let i = Math.max(0, md(cm, em)); i <= HORIZON; i++) if (after(x, am(cm, i)) >= 0) return am(cm, i)
    return undefined
  }

  return {
    p,
    hasPlan: !!P,
    now,
    cm,
    em,
    L,
    need,
    saved,
    left,
    end,
    per,
    put,
    can,
    dl,
    f,
    fa,
    hit,
    at,
    after,
    okm,
    eta: hit(f, need),
    etaA: hit(fa, need),
    will: at(f, em),
    free: after(L, em),
  }
}

/** Дневной лимит до конца месяца */
export const dailyLimit = (c: Calc): number => Math.max(0, c.can / c.dl)
