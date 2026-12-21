/**
 * Веб-конфигурация Firebase. Это не секрет: доступ защищают правила
 * Firestore (firestore.rules) и ограничение ключа доменом сайта.
 * Сервисные ключи сюда никогда не кладём.
 *
 * Пока поля пустые, приложение показывает экран «Firebase не подключён».
 * Владелец передаёт значения из консоли Firebase (ТЗ, раздел 11, шаг 3).
 */
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
}

export const isConfigured = (): boolean => Boolean(firebaseConfig.apiKey && firebaseConfig.projectId)
