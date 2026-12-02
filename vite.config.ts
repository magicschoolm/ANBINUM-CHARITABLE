import { randomBytes, timingSafeEqual } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { loadEnv, type Plugin, type PreviewServer, type ViteDevServer } from 'vite'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

type AdminCredentials = { username: string; password: string }
const sessions = new Set<string>()
const cookieName = 'anbinum_admin_session'

function matches(value: string, expected: string) {
  const a = Buffer.from(value)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

function sendJson(res: ServerResponse, status: number, body: object) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

function getSession(req: IncomingMessage) {
  const cookie = req.headers.cookie?.split(';').map(part => part.trim()).find(part => part.startsWith(`${cookieName}=`))
  return cookie?.slice(cookieName.length + 1)
}

async function readBody(req: IncomingMessage) {
  let body = ''
  for await (const chunk of req) {
    body += chunk.toString()
    if (body.length > 10_000) throw new Error('Request too large')
  }
  return JSON.parse(body) as Record<string, unknown>
}

function adminAuthPlugin(credentials: AdminCredentials): Plugin {
  const middleware = async (req: IncomingMessage, res: ServerResponse, next: (error?: unknown) => void) => {
    const path = new URL(req.url ?? '/', 'http://localhost').pathname
    if (!path.startsWith('/api/admin/')) return next()
    if (path === '/api/admin/login' && req.method === 'POST') {
      try {
        const body = await readBody(req)
        const username = typeof body.username === 'string' ? body.username : ''
        const password = typeof body.password === 'string' ? body.password : ''
        if (!credentials.username || !credentials.password || !matches(username, credentials.username) || !matches(password, credentials.password)) {
          return sendJson(res, credentials.username && credentials.password ? 401 : 503, { error: credentials.username && credentials.password ? 'Invalid login details.' : 'Admin credentials are not configured.' })
        }
        const session = randomBytes(32).toString('hex')
        sessions.add(session)
        res.setHeader('Set-Cookie', `${cookieName}=${session}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800`)
        return sendJson(res, 200, { authenticated: true })
      } catch {
        return sendJson(res, 400, { error: 'Invalid login request.' })
      }
    }
    if (path === '/api/admin/session' && req.method === 'GET') {
      return sendJson(res, 200, { authenticated: sessions.has(getSession(req) ?? '') })
    }
    if (path === '/api/admin/logout' && req.method === 'POST') {
      const session = getSession(req)
      if (session) sessions.delete(session)
      res.setHeader('Set-Cookie', `${cookieName}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`)
      return sendJson(res, 200, { authenticated: false })
    }
    return sendJson(res, 404, { error: 'Not found.' })
  }
  return {
    name: 'anbinum-local-admin-auth',
    configureServer(server: ViteDevServer) { server.middlewares.use(middleware) },
    configurePreviewServer(server: PreviewServer) { server.middlewares.use(middleware) }
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), adminAuthPlugin({ username: env.ADMIN_LOGIN_ID, password: env.ADMIN_PASSWORD })]
  }
})
