import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import {
  DynamoDBDocumentClient,
  ScanCommand,
  TransactGetCommand,
  TransactWriteCommand,
} from '@aws-sdk/lib-dynamodb'
import { type Store, type Table, type Key, type Change, Conflict } from './store'
export class DynamoStore implements Store {
  private db = DynamoDBDocumentClient.from(new DynamoDBClient({}))
  private name(t: Table) {
    const name = process.env[t.toUpperCase() + '_TABLE']
    if (!name) throw Error('Falta tabla ' + t)
    return name
  }
  async read(keys: Key[]) {
    const result = await this.db.send(
      new TransactGetCommand({
        TransactItems: keys.map(([t, id]) => ({ Get: { TableName: this.name(t), Key: { id } } })),
      }),
    )
    return keys.map((_, i) => (result.Responses?.[i].Item?.body as string | undefined) ?? null)
  }
  async list(t: Table) {
    const map = new Map<string, string>()
    let cursor: Record<string, any> | undefined
    do {
      const r = await this.db.send(
        new ScanCommand({ TableName: this.name(t), ExclusiveStartKey: cursor, ConsistentRead: true }),
      )
      for (const item of r.Items ?? []) map.set(item.id, item.body)
      cursor = r.LastEvaluatedKey
    } while (cursor)
    return map
  }
  async commit(changes: Change[]) {
    const TransactItems = changes.map(([t, id, prior, next]) => {
      const base = {
        TableName: this.name(t),
        ...(prior === null
          ? { ConditionExpression: 'attribute_not_exists(id)' }
          : {
              ConditionExpression: '#b = :b',
              ExpressionAttributeNames: { '#b': 'body' },
              ExpressionAttributeValues: { ':b': prior },
            }),
      }
      if (next === undefined) return { ConditionCheck: { ...base, Key: { id } } }
      if (next === null) return { Delete: { ...base, Key: { id } } }
      return { Put: { ...base, Item: { id, body: next } } }
    })
    try {
      await this.db.send(new TransactWriteCommand({ TransactItems }))
    } catch (e) {
      if (e instanceof Error && e.name === 'TransactionCanceledException') throw new Conflict()
      throw e
    }
  }
}
