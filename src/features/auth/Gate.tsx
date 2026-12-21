/** Экраны до входа: Firebase не подключён, вход, доступ закрыт. Без личных данных. */
import { useState, type FormEvent, type ReactNode } from 'react'
import { GoogleAuthProvider, createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup } from 'firebase/auth'
import { getAuthInstance } from '../../data/firebase'
import { signOutAndWipe } from './session'

function Frame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="gate">
      <header className="sign">
        <div className="w">
          <h1>Ситуационный центр</h1>
          <p className="big">{title}</p>
          <p className="sub" />
        </div>
      </header>
      <main className="w stack" id="main">
        {children}
      </main>
    </div>
  )
}

export function NotConfigured() {
  return (
    <Frame title="Firebase не подключён">
      <p>Эта сборка ещё не знает, к какому проекту Firebase обращаться. Владелец передаёт веб-конфигурацию, после этого здесь появится вход.</p>
    </Frame>
  )
}

const MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'Почта или пароль не подошли.',
  'auth/wrong-password': 'Почта или пароль не подошли.',
  'auth/user-not-found': 'Почта или пароль не подошли.',
  'auth/too-many-requests': 'Слишком много попыток. Подождите и повторите.',
  'auth/popup-blocked': 'Браузер не открыл окно входа. Разрешите всплывающие окна или войдите по почте.',
  'auth/popup-closed-by-user': 'Окно входа закрыто до конца входа.',
  'auth/network-request-failed': 'Нет сети. Для первого входа нужен интернет.',
  'auth/admin-restricted-operation': 'Создание новых аккаунтов отключено.',
  'auth/operation-not-allowed': 'Этот способ входа не включён в Firebase.',
  'auth/weak-password': 'Пароль слишком простой: нужно от 6 символов.',
  'auth/email-already-in-use': 'Аккаунт с этой почтой уже есть. Войдите.',
  'auth/unauthorized-domain': 'Этот адрес не добавлен в разрешённые домены Firebase Auth.',
}
const say = (e: unknown) => MESSAGES[(e as { code?: string }).code ?? ''] ?? 'Не получилось войти. Повторите.'

export function Login() {
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const auth = getAuthInstance()
  const run = async (f: () => Promise<unknown>) => {
    setBusy(true)
    setMsg('')
    try {
      await f()
    } catch (e) {
      setMsg(say(e))
    } finally {
      setBusy(false)
    }
  }
  const google = () => run(() => signInWithPopup(auth, new GoogleAuthProvider()))
  const byEmail = (e: FormEvent) => {
    e.preventDefault()
    void run(() => signInWithEmailAndPassword(auth, email.trim(), pass))
  }
  return (
    <Frame title="Вход">
      <p>Данные видны только владельцу. Войдите тем же способом, что и на других устройствах.</p>
      <button className="go" onClick={() => void google()} disabled={busy}>
        Войти через Google
      </button>
      <p className="m">Если окно Google не открывается в установленном приложении на iPhone, войдите по почте и паролю.</p>
      <form className="stack" onSubmit={byEmail}>
        <label>
          Почта
          <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Пароль
          <input type="password" autoComplete="current-password" required value={pass} onChange={(e) => setPass(e.target.value)} />
        </label>
        <div className="btns">
          <button className="go" disabled={busy}>
            Войти по почте
          </button>
          <button type="button" disabled={busy || !email} onClick={() => void run(() => createUserWithEmailAndPassword(auth, email.trim(), pass))}>
            Создать аккаунт
          </button>
          <button
            type="button"
            className="link"
            disabled={busy || !email}
            onClick={() => void run(() => sendPasswordResetEmail(auth, email.trim()).then(() => setMsg('Письмо для смены пароля отправлено.')))}
          >
            Забыли пароль
          </button>
        </div>
      </form>
      <p role="status" className={msg.startsWith('Письмо') ? 'ok' : 'red'}>
        {msg}
      </p>
    </Frame>
  )
}

export function Denied({ uid }: { uid: string }) {
  return (
    <Frame title="Доступ закрыт">
      <p>Вход выполнен, но правила базы пускают только один аккаунт. Если это первый вход владельца, внесите этот UID в firestore.rules вместо OWNER_UID и опубликуйте правила.</p>
      <code className="mono">{uid}</code>
      <div className="btns">
        <button onClick={() => void navigator.clipboard?.writeText(uid)}>Скопировать UID</button>
        <button onClick={() => location.reload()}>Проверить снова</button>
        <button onClick={() => void signOutAndWipe()}>Выйти и стереть данные с устройства</button>
      </div>
    </Frame>
  )
}

export function Loading({ text = 'Загружаю данные' }: { text?: string }) {
  return <Frame title={text}>{null}</Frame>
}
