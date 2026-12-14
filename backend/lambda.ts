import type { APIGatewayProxyEventV2WithJWTAuthorizer, DynamoDBStreamEvent } from 'aws-lambda'
import { DynamoStore } from './shared/dynamo'
import { getBoard, execute, failure } from './operations'
import { detect, deepAudit } from './guardian'
import { restore } from './recovery'
import { archive } from './shared/archive'
const db = new DynamoStore()
const reply = (statusCode: number, v: unknown) => ({
  statusCode,
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  body: JSON.stringify(v),
})
export async function api(event: APIGatewayProxyEventV2WithJWTAuthorizer) {
  const claims = event.requestContext.authorizer?.jwt?.claims
  if (!claims?.sub || claims.token_use !== 'access') return reply(401, { error: 'Inicia sesión.' })
  const simulation =
    process.env.SIMULATION === 'true' &&
    String(claims['cognito:groups'] || '').match(/\bdemostradores\b/) !== null
  const s = { actor: String(claims.sub), source: 'AWS · DynamoDB', simulation }
  try {
    if (event.routeKey === 'GET /api/board') return reply(200, await getBoard(db, s))
    if (event.routeKey === 'POST /api/action')
      return reply(200, await execute(db, JSON.parse(event.body || '{}'), s))
    return reply(404, { error: 'Ruta desconocida.' })
  } catch (e) {
    const error = failure(e)
    return reply(error.status, error)
  }
}
export async function guardian(event: DynamoDBStreamEvent) {
  const ids = new Set(event.Records.map((r) => r.dynamodb?.Keys?.id?.S))
  for (const id of ids) {
    if (!id) continue
    const incident = await detect(db, id)
    // Autorreparación (human-on-the-loop): solo si la referencia coincide con S3.
    if (incident && process.env.AUTO_REPAIR === 'true' && incident.source !== 'S3' && !incident.closed)
      await restore(db, incident.id, incident.key, 'Guardian').catch((e) => console.error('AUTO', e?.name))
  }
}
// EventBridge Scheduler → auditoría completa periódica.
export async function auditor() {
  const result = await deepAudit(db)
  console.log(JSON.stringify(result))
  return result
}
// Transactional Outbox → archivo inmutable en S3 (Object Lock).
export async function archivist(event: DynamoDBStreamEvent) {
  for (const r of event.Records) {
    if (r.eventName !== 'INSERT') continue
    const key = r.dynamodb?.NewImage?.id?.S
    const body = r.dynamodb?.NewImage?.body?.S
    if (!key || !body) continue
    const [id, v] = key.split('#')
    await archive(id, Number(v), body)
    await db.commit([['outbox', key, body, null]]).catch(() => {})
  }
}
