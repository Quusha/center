/**
 * Выход и стирание данных с устройства (ТЗ, раздел 3, пункт 10):
 * выход, очистка кэша Firestore, локального хранилища и кэша PWA.
 */
import { signOut } from 'firebase/auth'
import { clearIndexedDbPersistence, terminate } from 'firebase/firestore'
import { getAuthInstance, getDb } from '../../data/firebase'

export async function signOutAndWipe(): Promise<void> {
  try {
    await signOut(getAuthInstance())
  } catch {
    /* продолжаем стирать */
  }
  const db = getDb()
  try {
    await terminate(db)
    await clearIndexedDbPersistence(db)
  } catch {
    /* другая вкладка держит базу: удалим её ниже целиком */
  }
  try {
    localStorage.clear()
    sessionStorage.clear()
  } catch {
    /* хранилище недоступно */
  }
  if ('caches' in window) for (const k of await caches.keys()) await caches.delete(k)
  if ('serviceWorker' in navigator) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister()
  if ('indexedDB' in window && indexedDB.databases) {
    for (const d of await indexedDB.databases()) if (d.name && /firestore|firebase/i.test(d.name)) indexedDB.deleteDatabase(d.name)
  }
  location.replace(location.pathname)
}
