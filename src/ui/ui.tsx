/** Общие компоненты интерфейса. Текст пользователя выводится только как текст. */
import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { href, type RouteId } from '../app/routes'
import { N, num } from '../domain/format'
import type { Attention } from '../domain/attention'

export function Bar({ name, a, b, text }: { name: ReactNode; a: number; b: number; text: ReactNode }) {
  const pc = Math.max(0, Math.min(100, b ? (a / b) * 100 : 100))
  return (
    <div>
      <div className="row">
        <b>{name}</b>
        <span>{text}</span>
      </div>
      <div className="bar" role="img" aria-label={`${Math.round(pc)}%`}>
        <i style={{ width: pc + '%' }} />
      </div>
    </div>
  )
}

export const Go = ({ to, children }: { to: RouteId; children: ReactNode }) => <a href={href(to)}>{children}</a>

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'>

/** Поле с подписью */
export function Field({ label, value, onChange, className, ...rest }: InputProps & { label: ReactNode; value: string; onChange: (v: string) => void }) {
  return (
    <label className={className}>
      {label}
      <input value={value} onChange={(e) => onChange(e.target.value)} {...rest} />
    </label>
  )
}

/** Сумма в тенге: цифры с пробелами после ухода из поля */
export function MoneyField({ label, value, onChange, className, ...rest }: InputProps & { label: ReactNode; value: string; onChange: (v: string) => void }) {
  return (
    <label className={className}>
      {label}
      <input
        inputMode="numeric"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={(e) => e.target.value && onChange(num(N(e.target.value)))}
        {...rest}
      />
    </label>
  )
}

export function Select<T extends string>({ label, value, onChange, options, className }: { label: ReactNode; value: T; onChange: (v: T) => void; options: readonly (readonly [T, string])[]; className?: string }) {
  return (
    <label className={className}>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map(([v, t]) => (
          <option key={v} value={v}>
            {t}
          </option>
        ))}
      </select>
    </label>
  )
}

export function Check({ label, checked, onChange, right, id }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; right?: ReactNode; id?: string }) {
  const auto = useId()
  return (
    <label className="st" htmlFor={id ?? auto}>
      <input type="checkbox" id={id ?? auto} checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <div>{label}</div>
      <span>{right}</span>
    </label>
  )
}

/** Пункты «Требует внимания» */
export function AttentionList({ items }: { items: Attention[] }) {
  if (!items.length)
    return (
      <ul className="next">
        <li>Всё под контролем.</li>
      </ul>
    )
  return (
    <ul className="next">
      {items.map((x, i) => (
        <li key={i}>
          <b>
            {x.urgent && <span className="sr">Срочно: </span>}
            {x.title}
          </b>
          {x.alert && <span className="red">{x.alert} </span>}
          {x.text}
          {x.link && (
            <>
              {' '}
              <Go to={x.link.to}>{x.link.label}</Go>
            </>
          )}
        </li>
      ))}
    </ul>
  )
}

/** Подпись происхождения числа (ТЗ, раздел 9) */
export const Src = ({ k }: { k: 'own' | 'calc' | 'guess' }) => (
  <span className="tag" title={k === 'own' ? 'внесли вы' : k === 'calc' ? 'посчитано из ваших данных' : 'прикидка'}>
    {k === 'own' ? 'ваши данные' : k === 'calc' ? 'расчёт' : 'прикидка'}
  </span>
)

export function Empty({ children }: { children: ReactNode }) {
  return <p className="m">{children}</p>
}
