/**
 * Подключение Firebase. Офлайн-кэш на устройстве и несколько вкладок
 * (ТЗ, раздел 5). В режиме emulator всё идёт в локальный эмулятор.
 */
import { initializeApp, type FirebaseApp } from 'firebase/app'
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  connectAuthEmulator,
  indexedDBLocalPersistence,
  initializeAuth,
  type Auth,
} from 'firebase/auth'
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore'
import { firebaseConfig, isConfigured } from './firebase-config'

export const EMULATOR = import.meta.env.MODE === 'emulator'

let app: FirebaseApp | null = null
let auth: Auth | null = null
let db: Firestore | null = null

export const firebaseReady = (): boolean => EMULATOR || isConfigured()

function init(): void {
  if (app) return
  const cfg = EMULATOR ? { apiKey: 'demo-key', projectId: 'demo-center', authDomain: 'localhost', appId: 'demo' } : firebaseConfig
  app = initializeApp(cfg)
  auth = initializeAuth(app, {
    persistence: [indexedDBLocalPersistence, browserLocalPersistence],
    popupRedirectResolver: browserPopupRedirectResolver,
  })
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  })
  if (EMULATOR) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', 8080)
  }
}

export function getAuthInstance(): Auth {
  init()
  return auth!
}

export function getDb(): Firestore {
  init()
  return db!
}
