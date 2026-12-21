/** Корень: до входа только экран входа, после входа хранилище и разделы. */
import { useEffect, useState } from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { firebaseReady, getAuthInstance, getDb } from '../data/firebase'
import { Store } from '../data/store'
import { AppProvider, useApp } from './context'
import { useRoute, type RouteId } from './routes'
import { Denied, Loading, Login, NotConfigured } from '../features/auth/Gate'
import { Shell } from '../ui/Shell'
import { Today } from '../features/today/Today'
import { Habits } from '../features/habits/Habits'
import { Weight } from '../features/weight/Weight'
import { Budget } from '../features/money/Budget'
import { Ops } from '../features/money/Ops'
import { Car } from '../features/car/Car'
import { License } from '../features/license/License'
import { Phd } from '../features/phd/Phd'
import { More } from '../features/more/More'

export function App() {
  if (!firebaseReady()) return <NotConfigured />
  return <Authed />
}

function Authed() {
  const [user, setUser] = useState<User | null | undefined>(undefined)
  useEffect(() => onAuthStateChanged(getAuthInstance(), setUser), [])
  if (user === undefined) return <Loading text="Проверяю вход" />
  if (!user) return <Login />
  return <WithStore key={user.uid} uid={user.uid} />
}

function WithStore({ uid }: { uid: string }) {
  const [store] = useState(() => new Store(getDb(), uid))
  useEffect(() => {
    store.start()
    return () => store.stop()
  }, [store])
  return (
    <AppProvider store={store} uid={uid}>
      <Main />
    </AppProvider>
  )
}

const VIEWS: Record<RouteId, () => React.JSX.Element> = {
  today: Today,
  money: Budget,
  ops: Ops,
  car: Car,
  license: License,
  phd: Phd,
  weight: Weight,
  habits: Habits,
  more: More,
}

function Main() {
  const { snap, uid } = useApp()
  const route = useRoute()
  if (snap.denied) return <Denied uid={uid} />
  if (!snap.ready) return <Loading />
  const V = VIEWS[route]
  return (
    <Shell route={route}>
      <V />
    </Shell>
  )
}
