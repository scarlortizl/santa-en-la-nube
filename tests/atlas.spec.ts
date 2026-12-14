import { test, expect } from '@playwright/test'
import type { Board } from '../backend/shared/model'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('entered', 'yes'))
})
test('intro repetible, vuelo de un pedido y detalle sin cambiar su estado', async ({ page }) => {
  test.setTimeout(60000)
  const writes: string[] = []
  page.on('request', (req) => {
    if (req.method() === 'POST') writes.push(req.url())
  })
  const btn = (name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
  await page.goto('/')
  await expect(btn('Mapa 3D')).toHaveCount(0)
  await expect(page.getByRole('progressbar', { name: 'Cargando el mundo de Santa' })).toBeVisible()
  await btn('Omitir intro').click()
  await page.evaluate(() => {
    const seen: number[] = []
    new MutationObserver(() => {
      const bar = document.querySelector('.atlasOpening canvas')
      if (!bar) return
      const n = Number(bar.getAttribute('aria-valuenow'))
      if (seen.at(-1) !== n) seen.push(n)
      document.documentElement.dataset.percent = JSON.stringify(seen)
    }).observe(document.body, {
      childList: true,
      attributes: true,
      attributeFilter: ['aria-valuenow'],
      subtree: true,
    })
  })
  await btn('Repetir intro').click()
  await expect(page.locator('.atlas')).toHaveAttribute('data-phase', 'intro')
  await expect(page.locator('.atlas')).toHaveAttribute('data-phase', 'ready', { timeout: 6500 })
  const seen: number[] = JSON.parse((await page.locator('html').getAttribute('data-percent'))!)
  expect(seen[0]).toBe(0)
  expect(seen.at(-1)).toBe(100)
  expect(seen.length).toBeGreaterThan(8)
  expect(seen).toEqual([...seen].sort((a, b) => a - b))
  await page.getByLabel('Zona', { exact: true }).selectOption('Sudamérica')
  await expect(btn(/^España,/)).toHaveCount(0)
  await btn(/^Ecuador,/).click()
  await btn(/^Quito,/).click()
  await expect(page.locator('.atlas')).toHaveAttribute('data-phase', 'flying')
  await btn('Omitir vuelo').click()
  const parcel = page.locator('.mapOrder').first()
  const id = (await parcel.locator('small').first().innerText()).split(' ')[0]
  const status = await parcel.locator('.status').innerText()
  await btn('Seguir ' + id).click()
  await expect(page.locator('.skyJourney')).toContainText(id)
  await expect(page.locator('.atlas')).toHaveAttribute('data-phase', 'ready', { timeout: 12000 })
  await expect(parcel.locator('.status')).toHaveText(status)
  await parcel.locator('.openOrder').click()
  await expect(page.getByRole('dialog')).toContainText(id)
  await btn('Cerrar').click()
  await btn('Ecuador').click()
  await btn('Ver solicitudes').click()
  await expect(page.getByLabel('País', { exact: true })).toHaveValue('Ecuador')
  expect(writes).toEqual([])
})

test('zoom, arrastre, teclado y selección de un territorio fuera del marcador', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  // Un único marcador permite comprobar el acierto sobre el área del país.
  await page.route('**/api/board', async (route) => {
    const response = await route.fetch(),
      board: Board = await response.json()
    const ticket = board.tickets[0]
    Object.assign(ticket.ref.data!, { pais: 'Brasil', ciudad: 'Salvador' })
    await route.fulfill({ json: { ...board, tickets: [ticket] } })
  })
  await page.goto('/#mapa')
  const globe = page.locator('.globe')
  await expect(page.locator('.atlas')).toHaveAttribute('data-phase', 'ready')
  await expect(page.locator('.atlasOpening')).toHaveCount(0)
  const box = (await globe.boundingBox())!
  const r = Math.min(box.width * 0.448, box.height * 0.44)
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 100, y + 20, { steps: 5 })
  await page.mouse.up()
  await globe.press('ArrowLeft')
  await globe.press('+')
  await expect(globe).toHaveClass(/mapZoom/)
  await page.getByRole('button', { name: 'Centrar mapa' }).click()
  await expect(globe).not.toHaveClass(/mapZoom/)
  // 62° O, 5° S en la vista inicial. Está a más de 50 px del marcador a este tamaño.
  await page.mouse.click(x - 0.241 * r, y + 0.302 * r)
  await expect(page.locator('.sheetTop h2')).toContainText('Brasil')
  await expect(globe).toHaveClass(/mapZoom/)
  await page.mouse.click(x, y)
  await expect(page.locator('.sheetTop h2')).toContainText('Salvador')
  await expect(page.locator('.orderFlight')).toBeDisabled()
})

test('móvil sin WebGL y ciudad fuera del catálogo', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      ...args: Parameters<typeof original>
    ) {
      return args[0] === 'webgl2' ? null : original.apply(this, args)
    } as typeof original
  })
  await page.route('**/api/board', async (route) => {
    const board: Board = await (await route.fetch()).json()
    const t = board.tickets[0]
    Object.assign(t.ref.data!, { pais: 'Ecuador', ciudad: 'Valle Nevado' })
    await route.fulfill({ json: { ...board, tickets: [t] } })
  })
  await page.goto('/#mapa')
  await expect(page.locator('canvas[data-renderer=software]')).toHaveCount(1)
  await page.getByRole('button', { name: /^Ecuador,/ }).click()
  await page.getByRole('button', { name: /Valle Nevado/ }).click()
  await expect(page.locator('.sheetTop')).toContainText('sin coordenadas')
  await expect(page.locator('.openOrder')).toHaveCount(1)
  await expect(page.locator('.orderFlight')).toBeDisabled()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
})

test('Guayaquil en 3D, selección de parada, voz de Santa y vuelta a la ciudad', async ({ page }) => {
  test.setTimeout(75000)
  const problems: string[] = [],
    writes: string[] = []
  page.on('pageerror', (e) => problems.push(e.message))
  page.on('request', (r) => {
    if (r.method() === 'POST') writes.push(r.url())
  })
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (
      this: AudioBufferSourceNode,
      ...args: Parameters<typeof start>
    ) {
      if (this.buffer && this.buffer.duration > 1.5 && this.buffer.duration < 1.7) {
        const data = this.buffer.getChannelData(0)
        if (data.some((x) => Math.abs(x) > 0.24)) document.body.dataset.laugh = 'yes'
      }
      return start.apply(this, args)
    }
  })
  const btn = (name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
  await page.goto('/')
  await btn('Omitir intro').click()
  await btn(/^Ecuador,/).click()
  await btn(/^Guayaquil,/).click()
  await btn('Omitir vuelo').click()
  await expect(page.locator('.cityPortal[data-visible=true]')).toBeVisible({ timeout: 13000 })
  await expect(page.locator('.maplibregl-canvas')).toBeVisible()
  await expect(page.locator('.filmStage')).toBeVisible({ timeout: 20000 })
  await expect(page.locator('body')).toHaveAttribute('data-laugh', 'yes', { timeout: 7000 })
  await expect(page.locator('.filmLabel')).toContainText('¡Regalo entregado!', { timeout: 8000 })
  await expect(page.locator('.filmStage')).toHaveCount(0, { timeout: 9000 })
  const picker = page.getByLabel('Parada simulada', { exact: true })
  const opt = await picker.locator('option').allTextContents()
  expect(opt.length).toBeGreaterThan(1)
  await picker.selectOption({ index: 1 })
  await expect(page.locator('.dropInfo strong')).toHaveText(opt[1].split(' · ')[0])
  await btn('Ampliar ciudad').click()
  await expect(page.locator('.wideCity')).toBeVisible()
  await btn('Ciudad completa').click()
  await btn('Centrar entrega').click()
  await btn('Reducir vista').click()
  await btn('Girar ciudad').click()
  await btn('Volver a las ciudades').click()
  await expect(btn(/^Guayaquil,/)).toBeVisible()
  expect(problems).toEqual([])
  expect(writes).toEqual([])
})
test('la ficha abre el mismo pedido del mapa en móvil, con movimiento reducido y sin conexión de mapas', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 850 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route('https://tiles.openfreemap.org/**', (r) => r.abort())
  const btn = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto('/')
  await btn('Ir al taller').click()
  await btn('Abrir NAV-0001').click()
  const cached = page.waitForResponse((r) => r.url().includes('/ciudades/') && r.ok())
  await btn('Ver recorrido de Santa').click()
  await expect(page.locator('.cityPortal[data-visible=true]')).toBeVisible({ timeout: 10000 })
  await cached
  await expect(page.locator('.dropInfo')).toContainText('NAV-0001')
  await expect(page.locator('.filmStage')).toHaveCount(0)
  await expect(page.locator('.cityPortal')).toHaveAttribute('data-step', 'explore', { timeout: 10000 })
  await btn('Ver a Santa').click()
  await expect(page.locator('.filmLabel')).toContainText('NAV-0001')
  await btn('Explorar ciudad').click()
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390)
})
