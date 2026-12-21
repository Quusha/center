/** Каркас: боковое меню на компьютере, нижняя панель на пять пунктов на телефоне. */
import type { ReactNode } from 'react'
import { GROUPS, groupOf, href, type RouteId } from '../app/routes'
import { Header } from './Header'
import { UpdatePrompt } from './UpdatePrompt'

const ICONS: Record<string, ReactNode> = {
  today: <path d="M4 5h16v15H4zM4 10h16M9 3v4M15 3v4" />,
  money: <path d="M3 7h18v11H3zM3 11h18M7 15h4" />,
  goals: <path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z" />,
  health: <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" />,
  more: <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="4" />,
}

export function Shell({ route, children }: { route: RouteId; children: ReactNode }) {
  const g = groupOf(route)
  return (
    <>
      <a className="sr" href="#main">
        К содержанию
      </a>
      <Header route={route} />
      <div className="layout">
        <nav className="side" aria-label="Разделы">
          {GROUPS.map((x) => (
            <div key={x.id}>
              <p>{x.name}</p>
              {x.routes.map((r) => (
                <a key={r.id} href={href(r.id)} aria-current={r.id === route ? 'page' : undefined}>
                  {r.name}
                </a>
              ))}
            </div>
          ))}
        </nav>
        <div>
          {g.routes.length > 1 && (
            <nav className="tabs" aria-label={g.name}>
              <div className="w">
                {g.routes.map((r) => (
                  <a key={r.id} href={href(r.id)} aria-current={r.id === route ? 'page' : undefined}>
                    {r.name}
                  </a>
                ))}
              </div>
            </nav>
          )}
          <UpdatePrompt />
          <main id="main" className="w" tabIndex={-1}>
            {children}
          </main>
        </div>
      </div>
      <nav className="bottom" aria-label="Главное меню">
        {GROUPS.map((x) => (
          <a key={x.id} href={href(x.routes[0]!.id)} aria-current={x.id === g.id ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {ICONS[x.id]}
            </svg>
            {x.name}
          </a>
        ))}
      </nav>
    </>
  )
}
