import { test, expect } from '@playwright/test'
import { createServer } from 'vite'

test('acceso con Cognito, permisos del tablero y cierre de sesión', async ({ page, request }) => {
  const board = await (await request.get('/api/board')).json()
  const server = await createServer({
    configFile: 'frontend/vite.config.ts',
    envFile: false,
    define: {
      'import.meta.env.VITE_API_URL': JSON.stringify('https://taller.invalid'),
      'import.meta.env.VITE_REGION': JSON.stringify('prueba'),
      'import.meta.env.VITE_CLIENT_ID': JSON.stringify('prueba'),
    },
    server: { host: '127.0.0.1', port: 0, hmr: false },
  })
  try {
    await server.listen()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    // Todas las respuestas de nube se simulan, sin credenciales ni llamadas externas.
    await page.route('https://**/*', (route) => route.abort())
    await page.route('https://cognito-idp.prueba.amazonaws.com/', (route) => {
      const { AuthParameters } = route.request().postDataJSON()
      if (AuthParameters.PASSWORD !== 'prueba') {
        return route.fulfill({ status: 400, json: { __type: 'NotAuthorizedException' } })
      }
      return route.fulfill({
        json: { AuthenticationResult: { AccessToken: 'test-' + AuthParameters.USERNAME } },
      })
    })
    await page.route('https://taller.invalid/api/board', (route) => {
      const bearer = route.request().headers().authorization
      if (!['Bearer test-santa', 'Bearer test-jurado'].includes(bearer)) {
        return route.fulfill({ status: 401, json: {} })
      }
      return route.fulfill({ json: { ...board, simulation: bearer === 'Bearer test-santa' } })
    })
    await page.goto(server.resolvedUrls!.local[0])
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    for (const user of ['santa', 'jurado']) {
      await button('Descubre tu acceso').click()
      await page.locator('#elfName').fill(user)
      await page.locator('#elfPass').fill('incorrecta')
      await button('Entrar al taller').click()
      await expect(page.locator('.portal-script[role=alert]')).toBeVisible()
      expect(await page.evaluate(() => sessionStorage.getItem('session'))).toBeNull()
      await page.locator('#elfPass').fill('prueba')
      await button('Entrar al taller').click()
      await expect(page.locator('.profileName')).toContainText(user)
      await expect(button('Simular incidente')).toHaveCount(user === 'santa' ? 1 : 0)
      await button('Perfil').click()
      await button('Ver presentación').click()
      await button('Descubre tu acceso').click()
      await expect(page.locator('#elfName')).toHaveValue(user)
      await expect(page.locator('#elfName')).not.toBeEditable()
      await expect(page.locator('#elfPass')).toHaveCount(0)
      await button('Entrar al taller').click()
      await button('Perfil').click()
      await button('Cerrar sesión').click()
      await expect(button('Descubre tu acceso')).toBeVisible()
      expect(
        await page.evaluate(() => [sessionStorage.session, sessionStorage.elfAlias].filter(Boolean)),
      ).toEqual([])
    }
  } finally {
    await server.close()
  }
})
