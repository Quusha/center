/** Ещё: импорт и экспорт, тема, UID, выход со стиранием данных с устройства. */
import { useState } from 'react'
import { useApp } from '../../app/context'
import { ds } from '../../domain/dates'
import { F } from '../../domain/format'
import { D } from '../../domain/dates'
import { getDb } from '../../data/firebase'
import { download, exportAll, parseBackup, writeImport, MAX_IMPORT_BYTES, type Parsed } from '../../data/io'
import { COL_NAMES } from '../../data/schemas'
import { signOutAndWipe } from '../auth/session'
import { getTheme, setTheme, type Theme } from '../../ui/theme'

export function More() {
  const { data, uid, now, store, toast } = useApp()
  const [parsed, setParsed] = useState<Parsed | null>(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [theme, setT] = useState<Theme>(getTheme)
  const [confirmWipe, setConfirmWipe] = useState(false)

  const pick = async (file: File | undefined) => {
    setParsed(null)
    setErr('')
    if (!file) return
    if (file.size > MAX_IMPORT_BYTES) return setErr('Файл слишком большой.')
    const r = parseBackup(await file.text())
    if (r.ok) setParsed(r.value)
    else setErr(r.message)
  }
  const doImport = () => {
    if (!parsed) return
    // Не ждём промис: без сети данные запишутся локально и уйдут позже
    writeImport(getDb(), uid, parsed).catch(() => toast('Импорт не дошёл до базы. Проверьте сеть и доступ.'))
    toast(`Импортировано записей: ${parsed.total}`)
    setParsed(null)
  }
  const doExport = async () => {
    setBusy(true)
    try {
      const text = await exportAll(getDb(), uid, ds(now))
      download(`center-backup-${ds(now)}.json`, text)
      store.put('settings', 'main', { schemaVersion: 1, lastExport: ds(now) })
      toast('Копия скачана. Храните файл в надёжном месте.')
    } catch {
      toast('Не удалось собрать копию. Повторите.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="view">
      <div className="g2">
        <div className="stack">
          <h2>Резервная копия</h2>
          <p>Вся база одним файлом JSON, включая старые операции. Раз в месяц приложение напомнит о копии.</p>
          <p className="m">{data.settings?.lastExport ? `Последняя копия: ${F(D(data.settings.lastExport))}.` : 'Копий ещё не было.'}</p>
          <div>
            <button className="go" onClick={doExport} disabled={busy}>
              {busy ? 'Собираю копию' : 'Скачать копию'}
            </button>
          </div>

          <h2>Импорт данных</h2>
          <p>Выберите файл копии. Сначала покажу, сколько записей в каждом разделе, и только потом запишу. Повторный импорт того же файла не создаёт дублей: записи с теми же id перезаписываются.</p>
          <label>
            Файл копии, JSON
            <input type="file" accept="application/json,.json" onChange={(e) => void pick(e.target.files?.[0])} />
          </label>
          {err && (
            <p className="red" role="alert">
              {err}
            </p>
          )}
          {parsed && (
            <div className="note stack" role="region" aria-label="Предпросмотр импорта">
              <table className="mt">
                <thead>
                  <tr>
                    <th>Раздел</th>
                    <th>Записей</th>
                    <th>Пропущено</th>
                  </tr>
                </thead>
                <tbody>
                  {parsed.counts.map((x) => (
                    <tr key={x.col}>
                      <td>{COL_NAMES[x.col]}</td>
                      <td data-l="Записей">{x.ok}</td>
                      <td data-l="Пропущено" className={x.bad ? 'red' : ''}>
                        {x.bad}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {parsed.unknown.length > 0 && <p className="m">Разделы, которые эта версия пока не знает, пропущены: {parsed.unknown.join(', ')}.</p>}
              {parsed.counts.some((x) => x.bad) && <p className="m">Пропущены записи с неверными полями или датами.</p>}
              <div className="btns">
                <button className="go" onClick={doImport} disabled={!parsed.total}>
                  Записать {parsed.total}
                </button>
                <button onClick={() => setParsed(null)}>Отмена</button>
              </div>
            </div>
          )}
        </div>
        <div className="stack">
          <h2>Оформление</h2>
          <div className="btns" role="group" aria-label="Тема">
            {(
              [
                ['auto', 'Как в системе'],
                ['light', 'Светлая'],
                ['dark', 'Тёмная'],
              ] as const
            ).map(([k, t]) => (
              <button
                key={k}
                aria-pressed={theme === k}
                onClick={() => {
                  setTheme(k)
                  setT(k)
                }}
              >
                {t}
              </button>
            ))}
          </div>

          <h2>Аккаунт</h2>
          <p>Ваш UID нужен для правил Firestore. Он не секрет, но публиковать его незачем.</p>
          <code className="mono">{uid}</code>
          <button
            onClick={() => {
              void navigator.clipboard?.writeText(uid).then(() => toast('UID скопирован'))
            }}
          >
            Скопировать UID
          </button>

          <h2>Выход</h2>
          <p>Выход стирает с этого устройства копию базы, настройки и кэш приложения. Данные в облаке остаются.</p>
          {store.getSnapshot().sync !== 'saved' && <p className="red">Есть несохранённые записи. Дождитесь «Сохранено», иначе они пропадут.</p>}
          {!confirmWipe ? (
            <button onClick={() => setConfirmWipe(true)}>Выйти и стереть данные с устройства</button>
          ) : (
            <div className="btns">
              <button className="go" onClick={() => void signOutAndWipe()}>
                Да, выйти и стереть
              </button>
              <button onClick={() => setConfirmWipe(false)}>Отмена</button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
