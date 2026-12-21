/**
 * Сценарии этапа 1 против локального эмулятора. Данные вымышленные
 * (контрольный пример из ТЗ, раздел 7). Каждый тест создаёт свой аккаунт.
 */
import { expect, test, type Browser, type Page } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import { TEST_PASSWORD } from './fixtures'

const SAMPLE = fileURLToPath(new URL('./sample-backup.json', import.meta.url))
const email = () => `t${Date.now()}${Math.random().toString(36).slice(2, 6)}@center.test`

async function signUp(page: Page, mail: string) {
  await page.goto('./')
  await page.getByLabel('Почта').fill(mail)
  await page.getByLabel('Пароль').fill(TEST_PASSWORD)
  await page.getByRole('button', { name: 'Создать аккаунт' }).click()
  await expect(page.getByRole('heading', { name: 'Требует внимания' })).toBeVisible()
}

async function signIn(page: Page, mail: string) {
  await page.goto('./')
  await page.getByLabel('Почта').fill(mail)
  await page.getByLabel('Пароль').fill(TEST_PASSWORD)
  await page.getByRole('button', { name: 'Войти по почте' }).click()
  await expect(page.getByRole('heading', { name: 'Требует внимания' })).toBeVisible()
}

async function importSample(page: Page) {
  await page.goto('./#/more')
  await page.getByLabel('Файл копии, JSON').setInputFiles(SAMPLE)
  const preview = page.getByRole('region', { name: 'Предпросмотр импорта' })
  await expect(preview).toContainText('Операции')
  await preview.getByRole('button', { name: /Записать/ }).click()
}

const synced = (page: Page) => expect(page.locator('.sync')).toHaveText('Сохранено', { timeout: 20000 })
const nbsp = (s: string) => s.replace(/ /g, '\u00a0')

test('контрольный пример раздела 7 после импорта', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-15T12:00:00+05:00'))
  await signUp(page, email())
  await importSample(page)
  await synced(page)
  await page.goto('./#/money')
  const nums = page.locator('.nums')
  await expect(nums).toContainText(nbsp('2 540 000 ₸'))
  await expect(nums).toContainText(nbsp('130 000 ₸'))
  await expect(nums).toContainText(nbsp('4 118 ₸')) // 70 000 на 17 дней
  await expect(nums).toContainText('октябрь 2027')
  await expect(nums).toContainText('сентябрь 2027')
  const rows = page.locator('table.mt tbody tr')
  await expect(rows.nth(0)).toContainText(nbsp('330 000 ₸'))
  await expect(rows.nth(2)).toContainText(nbsp('450 000 ₸'))
  await expect(rows.nth(3)).toContainText(nbsp('950 000 ₸'))
  await page.goto('./#/car')
  await expect(page.getByText(/в месяц не хватит/).first()).toContainText(nbsp('54 115 ₸'))
  await expect(page.locator('.cmp').first()).toContainText(nbsp('184 115 ₸'))

  // повторный импорт не создаёт дублей
  await importSample(page)
  await synced(page)
  await page.goto('./#/ops')
  await page.getByLabel('Месяц').selectOption('2027-01')
  await expect(page.locator('.tx')).toHaveCount(4)
})

test('без сети запись видна сразу и уходит после появления связи', async ({ page, context }) => {
  await signUp(page, email())
  await synced(page)
  await context.setOffline(true)
  await page.getByLabel('Трата сегодня, ₸').fill('1234')
  await page.getByRole('button', { name: 'Записать трату' }).click()
  await expect(page.locator('.sync')).toHaveText(/Ждёт сети|Сохраняю/)
  await page.goto('./#/ops')
  await expect(page.locator('.tx').first()).toContainText(nbsp('1 234 ₸'))
  await context.setOffline(false)
  await synced(page)
})

async function device(browser: Browser, mail: string, fresh: boolean) {
  const ctx = await browser.newContext({ timezoneId: 'Asia/Almaty', locale: 'ru-RU' })
  const page = await ctx.newPage()
  if (fresh) await signUp(page, mail)
  else await signIn(page, mail)
  return { ctx, page }
}

test('запись с одного устройства появляется на другом без перезагрузки', async ({ browser }) => {
  const mail = email()
  const a = await device(browser, mail, true)
  const b = await device(browser, mail, false)
  await a.page.getByLabel('Трата сегодня, ₸').fill('777')
  await a.page.getByRole('button', { name: 'Записать трату' }).click()
  await b.page.goto('./#/ops')
  await expect(b.page.locator('.tx').first()).toContainText(nbsp('777 ₸'), { timeout: 20000 })
  await a.ctx.close()
  await b.ctx.close()
})

test('отметки двух привычек с двух устройств без сети не стирают друг друга', async ({ browser }) => {
  const mail = email()
  const a = await device(browser, mail, true)
  await importSample(a.page)
  await synced(a.page)
  const b = await device(browser, mail, false)
  await a.page.goto('./#/today')
  await b.page.goto('./#/today')
  await expect(b.page.getByRole('checkbox', { name: /Английский/ })).toBeVisible()
  await a.ctx.setOffline(true)
  await b.ctx.setOffline(true)
  // галочка ставится из локального снимка через миллисекунды, поэтому клик и ожидание
  await a.page.getByRole('checkbox', { name: /Ходьба/ }).click()
  await expect(a.page.getByRole('checkbox', { name: /Ходьба/ })).toBeChecked()
  await b.page.getByRole('checkbox', { name: /Английский/ }).click()
  await expect(b.page.getByRole('checkbox', { name: /Английский/ })).toBeChecked()
  await a.ctx.setOffline(false)
  await synced(a.page)
  await b.ctx.setOffline(false)
  await synced(b.page)
  for (const p of [a.page, b.page]) {
    await expect(p.getByRole('checkbox', { name: /Ходьба/ })).toBeChecked({ timeout: 20000 })
    await expect(p.getByRole('checkbox', { name: /Английский/ })).toBeChecked({ timeout: 20000 })
  }
  await a.ctx.close()
  await b.ctx.close()
})

test('удаление с кнопкой «Вернуть»', async ({ page }) => {
  await signUp(page, email())
  await page.getByLabel('Трата сегодня, ₸').fill('500')
  await page.getByRole('button', { name: 'Записать трату' }).click()
  await page.goto('./#/ops')
  await page.locator('.tx').first().getByRole('button', { name: /Изменить/ }).click()
  await page.getByRole('button', { name: 'Удалить' }).click()
  await expect(page.locator('.tx')).toHaveCount(0)
  await page.getByRole('button', { name: 'Вернуть' }).click()
  await expect(page.locator('.tx')).toHaveCount(1)
})

test('телефон: нижняя панель на пять пунктов, без горизонтальной прокрутки @phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await signUp(page, email())
  const nav = page.getByRole('navigation', { name: 'Главное меню' })
  await expect(nav.getByRole('link')).toHaveCount(5)
  for (const r of ['today', 'money', 'ops', 'car', 'license', 'phd', 'weight', 'habits', 'more']) {
    await page.goto('./#/' + r)
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, r).toBeLessThanOrEqual(0)
  }
})
