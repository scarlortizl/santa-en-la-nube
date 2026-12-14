// Carga inicial del archivo S3: envía la versión actual de cada registro de la Confiable a la Outbox.
import { DynamoStore } from '../backend/shared/dynamo'
if (!process.env.TRUSTED_TABLE || !process.env.OUTBOX_TABLE)
  throw Error('Define TRUSTED_TABLE y OUTBOX_TABLE.')
const db = new DynamoStore()
let n = 0
for (const [id, raw] of await db.list('trusted')) {
  await db.commit([['outbox', id + '#' + JSON.parse(raw).v, null, raw]]).then(
    () => n++,
    () => {},
  )
}
console.log('Enviados a la Outbox: ' + n)
