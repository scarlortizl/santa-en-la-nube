import { createServer } from 'node:http'
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs'
import { resolve, extname, sep } from 'node:path'
import { LocalStore } from './shared/sqlite'
import { execute, failure, getBoard } from './operations'
import { audit } from './guardian'
import { seed } from '../scripts/data'
const port = Number(process.env.PORT || 4321)
const root = resolve('frontend/dist')
mkdirSync('.local', { recursive: true })
const official = existsSync('.local/dataset.csv')
const db = new LocalStore(process.env.DB_PATH || '.local/' + (official ? 'taller' : 'muestra') + '.sqlite')
if (!(await db.list('trusted')).size) await seed(db)
await audit(db)
const session = { source: official ? 'Local · CSV' : 'Local · Muestra', actor: 'Santa', simulation: true }
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.gz': 'application/gzip',
}
createServer(async (req, res) => {
  const host = req.headers.host
  if (!['127.0.0.1:' + port, 'localhost:' + port].includes(host ?? '')) {
    res.writeHead(403).end()
    return
  }
  const url = new URL(req.url || '/', 'http://127.0.0.1')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Cache-Control', 'no-store')
  if (url.pathname === '/api/board' || url.pathname === '/api/action') {
    res.setHeader('Content-Type', 'application/json')
    try {
      if (req.method === 'GET' && url.pathname === '/api/board')
        return res.end(JSON.stringify(await getBoard(db, session)))
      if (
        req.method !== 'POST' ||
        url.pathname !== '/api/action' ||
        !req.headers['content-type']?.startsWith('application/json')
      )
        return res.writeHead(405).end()
      let raw = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        raw += chunk
        if (raw.length > 8192) return res.writeHead(413).end()
      }
      return res.end(JSON.stringify(await execute(db, JSON.parse(raw), session)))
    } catch (e) {
      const err = failure(e)
      return res.writeHead(err.status).end(JSON.stringify(err))
    }
  }
  const path = resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname))
  if (!path.startsWith(root + sep) || !existsSync(path) || !statSync(path).isFile())
    return res.writeHead(404).end('Recurso no disponible. Ejecuta npm run build.')
  res.setHeader('Content-Type', types[extname(path)] || 'application/octet-stream')
  if (extname(path) === '.mp4') {
    const total = statSync(path).size
    res.setHeader('Accept-Ranges', 'bytes')
    res.setHeader('Cache-Control', 'private, max-age=3600')
    const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
    if (range) {
      const start = Number(range[1]),
        end = range[2] ? Math.min(total - 1, Number(range[2])) : total - 1
      if (start > end) return res.writeHead(416, { 'Content-Range': 'bytes */' + total }).end()
      res.writeHead(206, {
        'Content-Range': 'bytes ' + start + '-' + end + '/' + total,
        'Content-Length': end - start + 1,
      })
      return createReadStream(path, { start, end }).pipe(res)
    }
    res.setHeader('Content-Length', total)
  }
  createReadStream(path).pipe(res)
}).listen(port, '127.0.0.1', () => console.log('Polo Norte · http://127.0.0.1:' + port))
