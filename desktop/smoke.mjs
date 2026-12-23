// Drives the packaged app end to end: node smoke.mjs <path to the installed executable>
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { _electron } from 'playwright-core'

const executablePath = process.argv[2]
assert(executablePath, 'Usage: node smoke.mjs <executable>')
const work = await mkdtemp(path.join(tmpdir(), 'parti-smoke-'))
const launch = async () => {
  const app = await _electron.launch({ executablePath, args: [`--user-data-dir=${path.join(work, 'profile')}`] })
  const page = await app.firstWindow()
  const problems = []
  page.on('pageerror', e => problems.push(e.message))
  page.on('console', m => m.type() === 'error' && problems.push(m.text()))
  page.on('request', r => /^https?:/.test(r.url()) && problems.push(`external request: ${r.url()}`))
  await page.getByRole('heading', { level: 1 }).waitFor()
  return { app, page, problems }
}
try {
  let { app, page, problems } = await launch()
  assert.equal(await app.evaluate(({ app }) => app.isPackaged), true)
  assert.equal(await page.evaluate(() => location.origin), 'app://parti')
  assert.equal(await page.getByRole('link', { name: 'indir' }).count(), 0, 'no download page inside the app')
  assert(await page.evaluate(() => document.fonts.load('16px "Inter Variable"').then(f => f.length)), 'bundled font')

  await page.getByRole('link', { name: 'Deneyi başlat' }).click()
  await page.getByRole('button', { name: 'Deneyi başlat' }).click()
  await page.getByText('Deney tamamlandı ve deney geçmişine kaydedildi.').waitFor({ timeout: 180_000 })
  await page.getByText('Tümü geçerli').waitFor()

  const csv = path.join(work, 'sonuclar.csv')
  await app.evaluate(({ session }, file) => {
    globalThis.saved = new Promise(resolve => session.defaultSession.once('will-download', (_, item) => { item.setSavePath(file); item.once('done', (_, state) => resolve([state, item.getFilename()])) }))
  }, csv)
  await page.getByRole('link', { name: 'Adım 3: Rapor' }).click()
  await page.getByRole('button', { name: /Ham sonuçlar/ }).click()
  assert.deepEqual(await app.evaluate(() => globalThis.saved), ['completed', 'sonuclar-20261018.csv'])
  assert.equal((await readFile(csv, 'utf8')).trim().split('\n').length, 1 + 300 * 2 * 14)

  const pdf = await app.evaluate(async ({ BrowserWindow }) => (await BrowserWindow.getAllWindows()[0].webContents.printToPDF({})).length)
  assert(pdf > 20_000, 'report renders to PDF')
  assert.deepEqual(problems, [])
  await app.close();

  ({ app, page, problems } = await launch())
  await page.getByText('300 problem · tohum 20261018').waitFor()
  if (process.argv[3]) await page.screenshot({ path: process.argv[3] })
  assert.deepEqual(problems, [])
  await app.close()
  console.log(`ok: ${executablePath}`)
} finally { await rm(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }) }
