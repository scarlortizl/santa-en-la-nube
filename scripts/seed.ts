import { existsSync } from 'node:fs'
import { DynamoStore } from '../backend/shared/dynamo'
import { seed } from './data'
if (!process.env.LIVE_TABLE || !process.env.TRUSTED_TABLE || !existsSync('.local/dataset.csv'))
  throw Error('Define LIVE_TABLE, TRUSTED_TABLE y proporciona .local/dataset.csv.')
await seed(new DynamoStore())
console.log('Carga completada.')
