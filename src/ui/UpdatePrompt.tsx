/**
 * Новая версия PWA: сообщение и кнопка. Страница сама не перезагружается,
 * чтобы не потерять ввод (ТЗ, раздел 5, пункт 9).
 */
import { useRegisterSW } from 'virtual:pwa-register/react'

export function UpdatePrompt() {
  const {
    needRefresh: [need, setNeed],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, r) {
      // проверять обновление раз в час, пока приложение открыто
      if (r) setInterval(() => void r.update(), 60 * 60 * 1000)
    },
  })
  if (!need) return null
  return (
    <div id="warn" role="status">
      <div className="w row" style={{ alignItems: 'center' }}>
        <span>Доступно обновление. Сохраните ввод и обновите.</span>
        <span className="btns">
          <button className="go" onClick={() => void updateServiceWorker(true)}>
            Обновить
          </button>
          <button onClick={() => setNeed(false)}>Позже</button>
        </span>
      </div>
    </div>
  )
}
