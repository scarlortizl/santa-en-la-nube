import { test, expect } from '@playwright/test'
test('demostración de sabotaje, bloqueo, recuperación y evidencia', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await page.getByRole('button', { name: 'Descubre tu acceso' }).click()
  await page.getByRole('button', { name: 'Entrar al taller' }).click()
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Abrir NAV-0001').click()
  await button('Editar').click()
  await page.getByLabel('Cantidad', { exact: true }).fill('2')
  await button('Guardar cambios').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await button('Simular incidente').click()
  await button('Iniciar simulación').click()
  await expect(page.locator('article')).toHaveCount(2)
  await expect(page.getByText('2 × Carbón')).toBeVisible()
  await expect(page.getByText('Registro eliminado')).toBeVisible()
  await button('Intentar despacho').first().click()
  await expect(page.locator('.toast.error')).toContainText('Despacho bloqueado')
  await button('Recuperar').first().click()
  await expect(page.locator('article')).toHaveCount(1)
  await button('Recuperar').click()
  await expect(page.getByText('El taller está protegido')).toBeVisible()
  await page.locator('.historyLine').first().click()
  const hashes = await page.locator('code').allTextContents()
  expect(hashes).toHaveLength(3)
  expect(hashes[0]).toBe(hashes[2])
  expect(hashes[0]).not.toBe(hashes[1])
  await button('Cerrar').click()
  await page.reload()
  await button('Abrir NAV-0001').click()
  await expect(page.getByText('2 × Bicicleta')).toBeVisible()
  await button('Despachar').click()
  await expect(page.locator('tr').nth(1)).toContainText('Enviado')
  expect(errors).toEqual([])
})
test('alta, filtros, edición y baja en móvil', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Descubre tu acceso' }).click()
  await page.getByRole('button', { name: 'Entrar al taller' }).click()
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Nueva solicitud').click()
  for (const [field, val] of Object.entries({
    nombre: 'Luna',
    apellido: 'Nevada',
    edad: '9',
    ciudad: 'Quito',
    pais: 'Ecuador',
    regalo: 'Tren de madera',
  }))
    await page.locator('input[name=' + field + ']').fill(val)
  await button('Crear solicitud').click()
  await expect(page.getByText('Luna Nevada')).toBeVisible()
  await page.getByLabel('Buscar solicitudes').fill('Tren de madera')
  await page.getByText('Luna Nevada').click()
  await button('Eliminar').click()
  await button('Confirmar baja').click()
  await expect(page.getByText('Luna Nevada')).toHaveCount(0)
  await button('Reportes').click()
  await page.getByRole('button', { name: /Ecuador/ }).click()
  await expect(page.getByLabel('País', { exact: true })).toHaveValue('Ecuador')
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390)
  await button('Pausar animaciones').click()
  await page.reload()
  await expect(button('Activar animaciones')).toBeVisible()
})
test('autorreparación, revisión y reporte de integridad', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Descubre tu acceso' }).click()
  await page.getByRole('button', { name: 'Entrar al taller' }).click()
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Simular incidente').click()
  await page.getByText('Autorreparación de esta simulación').click()
  await button('Iniciar simulación').click()
  await expect(page.getByText('Autorreparado', { exact: true })).toHaveCount(2)
  await button('Verificar datos').click()
  await expect(page.getByText('Las huellas coinciden')).toBeVisible()
  await page.locator('.historyLine').first().click()
  await button('Confirmar revisión').click()
  await expect(page.getByText('Revisado', { exact: true })).toBeVisible()
})
test('el giro de la credencial muestra una sola cara en ambos sentidos', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const elf = page.locator('.elf-cutout-photo')
  const barcode = page.locator('.barcode')
  const input = page.locator('#elfName')
  const front = async () => {
    await expect(elf).toBeVisible()
    await expect(barcode).toBeVisible()
    await expect(input).toBeHidden()
  }
  await front()
  await page.getByRole('button', { name: 'Descubre tu acceso' }).click()
  await expect(elf).toBeHidden()
  await expect(barcode).toBeHidden()
  await expect(input).toBeVisible()
  await input.fill('Estrella')
  await page.getByRole('button', { name: 'Ver credencial' }).click()
  await front()
  await page.getByRole('button', { name: 'Descubre tu acceso' }).click()
  await expect(input).toBeVisible()
  await expect(input).toHaveValue('Estrella')
  await page.keyboard.press('Escape')
  await front()
})
test('entrada, controles de movimiento y repetición', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Santa en la nube' })).toBeVisible()
  const badge = page.locator('.badge')
  await expect(badge).toHaveAttribute('data-rest', 'false')
  await page.mouse.move(185, 275)
  await expect(page.locator('.welcome')).toHaveCSS('--mx', '185px')
  await expect(page.locator('.welcome')).toHaveCSS('--my', '275px')
  await expect(page.locator('.aura')).toHaveCSS('mix-blend-mode', 'screen')
  await expect(page.locator('.magic-sparkle, .cursor-sparkles-layer')).toHaveCount(0)
  await page.getByRole('button', { name: 'Fijar credencial' }).click()
  await expect(badge).toHaveAttribute('data-rest', 'true')
  await page.getByRole('button', { name: 'Activar balanceo' }).click()
  await page.getByRole('button', { name: 'Pausar animaciones' }).click()
  await expect(badge).toHaveAttribute('data-rest', 'true')
  await page.getByRole('button', { name: 'Toca para ingresar' }).click()
  await page.getByLabel('Nombre de elfo').fill('Estrella')
  await page.getByLabel('Contraseña secreta').fill('textoDePrueba')
  await page.getByRole('button', { name: 'Mostrar contraseña' }).click()
  await expect(page.locator('#elfPass')).toHaveAttribute('type', 'text')
  await page.getByRole('checkbox', { name: 'Recordarme' }).check()
  await page.getByRole('button', { name: 'Entrar al taller' }).click()
  await expect(page.locator('.profileName')).toContainText('Estrella')
  await expect(page.locator('.atlasOpening,.snowPassage')).toHaveCount(0)
  expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))).not.toContain(
    'textoDePrueba',
  )
  await page.getByRole('button', { name: 'Repetir presentación' }).click()
  await expect(page.locator('.card-front')).toBeVisible()
  await page.getByRole('button', { name: 'Descubre tu acceso' }).click()
  await expect(page.getByLabel('Nombre de elfo')).toHaveValue('Estrella')
  await expect(page.locator('#elfPass')).toHaveValue('')
  await page.getByRole('button', { name: 'Ver credencial' }).click()
  await page.getByRole('button', { name: 'Activar animaciones' }).click()
  await page.keyboard.press('Escape')
  await expect(page.locator('table')).toBeVisible()
})

test('el emblema, la música y las ilustraciones acompañan al visitante', async ({ page }) => {
  await page.goto('/')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const emblem = page.getByRole('img', { name: 'UCSG · Facultad de Ingeniería' })
  await expect(emblem).toBeVisible()
  await expect.poll(() => emblem.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0)
  await button('Ajustes de sonido').click()
  await button('Activar música').click()
  await button('Cerrar ajustes').click()
  await page.getByRole('button', { name: 'Descubre tu acceso' }).click()
  await button('Entrar al taller').click()
  await expect(page.locator('.welcome')).toHaveCount(0)
  await expect(emblem).toBeVisible()
  await button('Ajustes de sonido').click()
  await button('Silenciar música').click()
  await expect(button('Activar música')).toBeVisible()
  await button('Cerrar ajustes').click()
  for (const [tab, asset] of [
    ['Resumen', 'elfos-pareja'],
    ['Solicitudes', 'elfo-colgado'],
    ['Guardian', 'elfo-secreto'],
    ['Reportes', 'elfo-saluda'],
  ]) {
    await button(tab).click()
    await expect(
      page.getByRole('heading', { name: tab === 'Resumen' ? 'Santa en la Nube' : tab, exact: true }),
    ).toBeVisible()
    const illustration = page.locator('.heroElf')
    await expect(illustration).toHaveAttribute('src', '/elfos/' + asset + '.webp')
    await page.locator('.hero').scrollIntoViewIfNeeded()
    await expect
      .poll(() => illustration.evaluate((el: HTMLImageElement) => el.naturalWidth))
      .toBeGreaterThan(0)
    await expect(emblem).toBeVisible()
  }
})
test('el gráfico conserva barras visibles y proporcionales con movimiento reducido', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: 'Descubre tu acceso' }).click()
  await page.getByRole('button', { name: 'Entrar al taller' }).click()
  await expect(page.getByRole('button', { name: 'Activar animaciones' })).toBeVisible()
  await page.getByRole('button', { name: 'Reportes' }).click()
  const bars = page.locator('.countryGrid .countryName i')
  await expect(bars.first()).toBeVisible()
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 850 })
    await expect(page.locator('header .faculty')).toBeInViewport()
    const chart = await bars.evaluateAll((nodes) =>
      nodes.map((bar) => ({
        width: bar.getBoundingClientRect().width,
        track: bar.parentElement!.getBoundingClientRect().width,
        count: Number(bar.closest('button')!.querySelector('b')!.textContent),
      })),
    )
    expect(chart[0].width).toBeGreaterThan(50)
    for (const { width: w, track, count } of chart)
      expect(Math.abs(w - (track * count) / chart[0].count)).toBeLessThan(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
})

test('la ventisca cubre la portada al cambiar al taller y libera los controles', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.evaluate(() => {
    const observer = new MutationObserver(() => {
      const canvas = document.querySelector<HTMLCanvasElement>('.snowPassage')
      if (!canvas || !document.querySelector('.workshop,.start')) return
      const ctx = canvas.getContext('2d')!
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data
      let covered = true
      for (let i = 3; i < pixels.length; i += 4) {
        if (pixels[i] !== 255) {
          covered = false
          break
        }
      }
      document.documentElement.dataset.snowCoverage = String(covered)
      observer.disconnect()
    })
    observer.observe(document.body, { childList: true, subtree: true })
  })
  await page.getByRole('button', { name: 'Descubre tu acceso' }).click()
  await page.getByRole('button', { name: 'Entrar al taller' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-snow-coverage', 'true')
  await expect(page.locator('.snowPassage')).toHaveCount(0)
  const film = page.locator('.atlasOpening')
  const surface = film.locator('.planetSurface')
  await expect(surface).toBeVisible()
  await expect(film.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100')
  const globe = await surface.elementHandle()
  await expect(film).toHaveCount(0)
  await expect(page.locator('.globe .planetSurface')).toBeVisible()
  expect(await globe!.evaluate((el) => el === document.querySelector('.globe .planetSurface'))).toBe(true)
  await page.getByRole('button', { name: 'Acercar', exact: true }).click()
  await expect(page.locator('.globe')).toHaveClass(/mapZoom/)
  await page.getByRole('button', { name: 'Repetir intro' }).click()
  await expect(film).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(film).toHaveCount(0)
  await expect(page.locator('.globe .planetSurface')).toBeVisible()
  await expect(page.locator('.globe')).not.toHaveClass(/mapZoom/)
  await page.getByRole('button', { name: 'Reportes' }).click()
  await expect(page.locator('.roomGust')).toBeVisible()
  await expect(page.locator('.roomGust')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Reportes' })).toBeVisible()
})

test('el audio responde a clics, escritura y navegación, y recuerda el silencio', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  // Medir la salida sintetizada en Chrome sin usar micrófono ni audio del equipo.
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
      const result = Reflect.apply(connect, this, args)
      if (args[0] === this.context.destination) {
        const analyser = this.context.createAnalyser()
        analyser.fftSize = 4096
        Reflect.apply(connect, this, [analyser])
        const samples = new Float32Array(analyser.fftSize)
        window.setInterval(() => {
          analyser.getFloatTimeDomainData(samples)
          if (samples.some((n) => Math.abs(n) > 0.003)) document.documentElement.dataset.soundPeak = 'yes'
        }, 25)
      }
      return result
    } as typeof connect
  })
  await page.goto('/')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const heard = () => expect(page.locator('html')).toHaveAttribute('data-sound-peak', 'yes')
  const reset = async () => {
    await page.evaluate(() => delete document.documentElement.dataset.soundPeak)
  }
  await button('Ajustes de sonido').click()
  await heard()
  await button('Activar música').click()
  await page.getByLabel('Volumen de música').fill('23')
  await button('Silenciar música').click()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Descubre tu acceso' }).click()
  await button('Entrar al taller').click()
  await expect(page.locator('.snowPassage')).toHaveCount(0)
  await expect(page.locator('.atlasOpening')).toHaveCount(0)
  await page.getByRole('heading', { name: 'Santa en la Nube' }).waitFor()
  await page.waitForTimeout(610)
  await reset()
  await page.getByLabel('Buscar solicitudes').pressSequentially('Luna', { delay: 84 })
  await heard()
  await page.waitForTimeout(220)
  await reset()
  await button('Guardian').click()
  await heard()
  await button('Ajustes de sonido').click()
  await button('Silenciar todo').click()
  await expect(button('Activar sonido')).toBeVisible()
  await page.reload()
  await button('Ajustes de sonido').click()
  await expect(page.getByLabel('Volumen de música')).toHaveValue('23')
  await expect(button('Activar sonido')).toBeVisible()
  await button('Cerrar ajustes').click()
  await button('Solicitudes').click()
  await page.getByLabel('Buscar solicitudes').pressSequentially('Luna', { delay: 84 })
  await expect(page.locator('html')).not.toHaveAttribute('data-sound-peak', 'yes')
  await button('Ajustes de sonido').click()
  await button('Activar sonido').click()
  await heard()
})
