/** Индикатор «Сохранено», «Ждёт сети», «Ошибка» */
import { useApp } from '../app/context'

const TEXT = { saved: 'Сохранено', pending: 'Сохраняю', offline: 'Ждёт сети', error: 'Ошибка' } as const

export function SyncBadge() {
  const { snap, store } = useApp()
  return (
    <span className={'sync ' + snap.sync} role="status" title={snap.syncError || undefined}>
      <i aria-hidden="true" />
      {TEXT[snap.sync]}
      {snap.sync === 'error' && (
        <button onClick={() => store.clearError()} aria-label={'Скрыть ошибку: ' + snap.syncError}>
          скрыть
        </button>
      )}
    </span>
  )
}
