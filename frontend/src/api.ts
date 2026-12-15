import type { Action, Board } from '../../backend/shared/model'
const base = import.meta.env.VITE_API_URL || ''
export const cloud = !!base
export async function login(username: string, password: string) {
  const region = import.meta.env.VITE_REGION
  const res = await fetch('https://cognito-idp.' + region + '.amazonaws.com/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-amz-json-1.1',
      'X-Amz-Target': 'AWSCognitoIdentityProviderService.InitiateAuth',
    },
    body: JSON.stringify({
      ClientId: import.meta.env.VITE_CLIENT_ID,
      AuthFlow: 'USER_PASSWORD_AUTH',
      AuthParameters: { USERNAME: username, PASSWORD: password },
    }),
  })
  const token = (await res.json()).AuthenticationResult?.AccessToken
  if (!res.ok || typeof token !== 'string' || !token.trim()) throw Error('Verifica tu usuario y contraseña.')
  sessionStorage.setItem('session', token)
  sessionStorage.setItem('elfAlias', username)
}
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}
async function request(a?: Action) {
  const r = await fetch(base + '/api/' + (a ? 'action' : 'board'), {
    method: a ? 'POST' : 'GET',
    headers: {
      ...(a ? { 'Content-Type': 'application/json' } : {}),
      ...(cloud ? { Authorization: 'Bearer ' + sessionStorage.getItem('session') } : {}),
    },
    body: a ? JSON.stringify(a) : undefined,
  })
  if (cloud && r.status === 401) {
    sessionStorage.removeItem('session')
    sessionStorage.removeItem('elfAlias')
    location.reload()
  }
  const result = await r.json()
  if (!r.ok) throw new ApiError(r.status, result.error || 'No se completó la operación.')
  return result
}
export const getBoard = (): Promise<Board> => request()
export const act = (a: Action) => request(a)
