import { expect, test } from '@playwright/test'
const ROUTES = ['/', '/train', '/train/session/sculpt', '/train/session/swim', '/train/library', '/train/ex/leg-press', '/train/day/2027-01-04', '/train/swim', '/train/custom/new', '/train/history', '/train/log', '/nourish', '/nourish/ideas', '/progress', '/progress/entry/baseline', '/progress/photos', '/me', '/me/garden', '/me/achievements', '/me/journey', '/me/habits', '/me/relax', '/me/homes', '/me/supplements', '/me/cycle', '/me/smoke', '/me/review', '/me/reminders', '/me/settings', '/me/data']
async function ready(page: import('@playwright/test').Page) { await page.clock.install({ time: new Date('2027-01-04T10:00:00Z') }); await page.goto('/'); await page.getByLabel('What should I call you?').fill('Camille'); await page.getByRole('button', { name: 'Begin' }).click(); await expect(page.getByRole('navigation')).toBeVisible() }

test('19 a workout works fully offline, including a cold start', async ({ page, context }) => {
  await ready(page); await page.evaluate(() => navigator.serviceWorker.ready); await page.reload()
  await context.setOffline(true); await page.reload(); await page.getByRole('button', { name: 'Let’s move' }).click(); await page.getByRole('button', { name: 'Start', exact: true }).click(); await page.getByRole('button', { name: /^Done/ }).click()
  await page.getByLabel('resistance', { exact: true }).fill('40'); await page.getByRole('button', { name: 'Complete set' }).click(); await page.reload(); await expect(page.getByText('40 kg × 12 reps')).toBeVisible()
  await context.setOffline(false)
})
for (const width of [320, 375]) for (const dark of [false, true]) test(`20 every screen fits ${width}px, ${dark ? 'dark' : 'light'}: no overflow, small targets or unnamed controls`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: dark ? 'dark' : 'light', reducedMotion: 'reduce' }); await page.setViewportSize({ width, height: 640 }); const errors: string[] = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await ready(page)
  const check = (r: string) => page.evaluate(r => {
    const bad: string[] = []
    if (document.documentElement.scrollWidth > innerWidth) bad.push(`${r}: overflows to ${document.documentElement.scrollWidth}`)
    for (const e of document.querySelectorAll<HTMLElement>('button, a, input, select, textarea')) {
      const b = e.getBoundingClientRect(); if (!b.width || e.closest('.segs') || (e as HTMLInputElement).type === 'file') continue
      const name = e.getAttribute('aria-label') || e.textContent || (e as HTMLInputElement).labels?.[0]?.textContent
      if (!name?.trim()) bad.push(`${r}: unnamed ${e.outerHTML.slice(0, 90)}`)
      if (b.height < 44 && !e.closest('.stepper')) bad.push(`${r}: ${Math.round(b.height)}px tall “${name}”`)
      if (e.tagName === 'BUTTON' && e.scrollWidth > e.clientWidth + 1) bad.push(`${r}: clipped “${name}”`)
    }
    return bad
  }, r)
  const all: string[] = []
  for (const r of ROUTES) { await page.evaluate(h => { location.hash = h }, r); await page.waitForTimeout(40); all.push(...await check(r)) }
  await page.evaluate(() => { location.hash = '/train/session/tone' }); await page.getByRole('button', { name: 'Start', exact: true }).click(); all.push(...await check('gym cardio')); await page.getByRole('button', { name: 'Next' }).click(); all.push(...await check('gym strength')); await page.getByRole('button', { name: 'Complete set' }).click(); all.push(...await check('gym rest'))
  expect(all).toEqual([]); expect(errors).toEqual([])
})
