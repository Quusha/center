/**
 * Веб-конфигурация Firebase. Это не секрет: доступ защищают правила
 * Firestore (firestore.rules) и ограничение ключа доменом сайта.
 * Сервисные ключи сюда никогда не кладём.
 *
 * Пока поля пустые, приложение показывает экран «Firebase не подключён».
 * Владелец передаёт значения из консоли Firebase (ТЗ, раздел 11, шаг 3).
 */
export const firebaseConfig = {
  apiKey: 'AIzaSyBAladpgseoFJZBqExQFb5QX93PNfqifgc',
  authDomain: 'center-515dc.firebaseapp.com',
  projectId: 'center-515dc',
  storageBucket: 'center-515dc.firebasestorage.app',
  messagingSenderId: '954985488462',
  appId: '1:954985488462:web:3baaf370f8d937aaa7a31f',
  // measurementId не берём: аналитики в приложении нет (ТЗ, раздел 2 и 3)
}

export const isConfigured = (): boolean => Boolean(firebaseConfig.apiKey && firebaseConfig.projectId)
