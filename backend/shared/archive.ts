import { S3Client, ListObjectsV2Command, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3'
import { SNSClient, PublishCommand } from '@aws-sdk/client-sns'
// Sin ARCHIVE_BUCKET (modo local) el archivo inmutable no existe y no se consulta.
const Bucket = process.env.ARCHIVE_BUCKET
const s3 = Bucket ? new S3Client({}) : null
const topic = process.env.ALERT_TOPIC
const sns = topic ? new SNSClient({}) : null
const key = (id: string, v: number) => `registros/${id}/v${String(v).padStart(6, '0')}.json`
export async function archive(id: string, v: number, body: string) {
  if (!s3) return
  await s3.send(
    new PutObjectCommand({ Bucket, Key: key(id, v), Body: body, ContentType: 'application/json' }),
  )
}
// Última versión autorizada guardada en S3 (Object Lock: no se puede sobrescribir ni borrar).
export async function archived(id: string): Promise<string | null> {
  if (!s3) return null
  const list = await s3.send(new ListObjectsV2Command({ Bucket, Prefix: `registros/${id}/` }))
  const last = (list.Contents ?? [])
    .map((o) => o.Key!)
    .sort()
    .pop()
  if (!last) return null
  const obj = await s3.send(new GetObjectCommand({ Bucket, Key: last }))
  return (await obj.Body?.transformToString()) ?? null
}
export async function alert(subject: string, message: string) {
  if (!sns) return
  try {
    await sns.send(new PublishCommand({ TopicArn: topic, Subject: subject.slice(0, 99), Message: message }))
  } catch (e) {
    console.error('SNS', e instanceof Error ? e.name : e)
  }
}
