// Проверка на секреты и приватные файлы (ТЗ, раздел 3, пункт 11).
// Нашлось хоть что-то: код выхода 1, сборка падает.
// Запуск: npm run check:private  (в CI и в git pre-commit)
//
// Дополнительно читает локальный файл .private-markers (не в git): по строке на маркер,
// например фрагменты личных данных, которые не должны попасть в репозиторий.
import { execSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'

const staged = process.argv.includes('--staged')
const files = execSync(staged ? 'git diff --cached --name-only --diff-filter=ACMR' : 'git ls-files', { encoding: 'utf8' })
  .split('\n')
  .map((s) => s.trim())
  .filter(Boolean)

const FORBIDDEN_NAMES = [
  [/(^|\/)reference-app\.html$/i, 'эталон с личными данными'],
  [/private[^/]*\.json$/i, 'файл с личными данными'],
  [/\.pdf$/i, 'PDF (выписки и документы)'],
  [/(^|\/)\.env(\.|$)/i, 'файл окружения'],
  [/service-account[^/]*\.json$/i, 'сервисный ключ'],
  [/(^|\/)\.private-markers$/i, 'список приватных маркеров'],
]

const PATTERNS = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'закрытый ключ'],
  [/"type"\s*:\s*"service_account"/, 'сервисный аккаунт Google'],
  [/\b\d{8,10}:AA[A-Za-z0-9_-]{30,}\b/, 'токен Telegram-бота'],
  [/\bsk-ant-[A-Za-z0-9_-]{20,}/, 'ключ Anthropic'],
  [/\bsk-[A-Za-z0-9]{32,}\b/, 'ключ ИИ'],
  [/\bghp_[A-Za-z0-9]{30,}\b/, 'токен GitHub'],
  [/\bgithub_pat_[A-Za-z0-9_]{30,}\b/, 'токен GitHub'],
  [/\bxox[abp]-[A-Za-z0-9-]{10,}/, 'токен Slack'],
  [/"collections"\s*:\s*\{[\s\S]*"plan"\s*:\s*\{\s*"main"/, 'похоже на копию базы'],
]
// Веб-ключ Firebase не секрет, но допустим только в одном файле
const FIREBASE_KEY = /\bAIza[0-9A-Za-z_-]{35}\b/
const FIREBASE_OK = new Set(['src/data/firebase-config.ts'])
// Вымышленные тестовые данные разрешены
const SAMPLE_OK = new Set(['tests/e2e/sample-backup.json', 'src/data/io.test.ts'])

const markers = existsSync('.private-markers')
  ? readFileSync('.private-markers', 'utf8')
      .split('\n')
      .map((s) => s.trim())
      .filter((s) => s && !s.startsWith('#') && s.length >= 4)
  : []

const problems = []
for (const f of files) {
  for (const [re, why] of FORBIDDEN_NAMES) if (re.test(f)) problems.push(`${f}: ${why}`)
  if (!existsSync(f)) continue
  let text
  try {
    const buf = readFileSync(f)
    if (buf.length > 5e6 || buf.includes(0)) continue
    text = buf.toString('utf8')
  } catch {
    continue
  }
  for (const [re, why] of PATTERNS) {
    if (why === 'похоже на копию базы' && SAMPLE_OK.has(f)) continue
    if (re.test(text)) problems.push(`${f}: ${why}`)
  }
  if (FIREBASE_KEY.test(text) && !FIREBASE_OK.has(f)) problems.push(`${f}: ключ Firebase вне firebase-config.ts`)
  for (const m of markers) if (text.toLowerCase().includes(m.toLowerCase())) problems.push(`${f}: найден приватный маркер`)
}

if (problems.length) {
  console.error('Найдены приватные данные или секреты:\n' + problems.map((p) => '  ' + p).join('\n'))
  process.exit(1)
}
console.log(`Проверено файлов: ${files.length}. Секретов и приватных файлов нет.${markers.length ? ` Маркеров: ${markers.length}.` : ''}`)
