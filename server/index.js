import { createHmac, scryptSync, timingSafeEqual } from 'node:crypto'
import express from 'express'
import pg from 'pg'

const { Pool } = pg
const {
  ADMIN_PASSWORD,
  DATABASE_URL,
  SESSION_SECRET,
  ALLOWED_ORIGINS = 'https://thales-boardman.github.io,http://localhost:5173,http://localhost:4173,http://127.0.0.1:5173'
} = process.env

if (!ADMIN_PASSWORD || !DATABASE_URL || !SESSION_SECRET || SESSION_SECRET.length < 32) {
  throw new Error('Configure ADMIN_PASSWORD, DATABASE_URL e SESSION_SECRET (mínimo 32 caracteres).')
}

const allowedOrigins = new Set(ALLOWED_ORIGINS.split(',').map(origin => origin.trim()).filter(Boolean))
const passwordDigest = scryptSync(ADMIN_PASSWORD, SESSION_SECRET, 64)
const tokenLifetime = 12 * 60 * 60 * 1000
const loginWindow = 15 * 60 * 1000
const maxLoginAttempts = 5
const loginAttempts = new Map()
const pool = new Pool({ connectionString: DATABASE_URL })
const app = express()

app.set('trust proxy', 1)
app.disable('x-powered-by')
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')

  const origin = req.get('origin')
  if (origin && allowedOrigins.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Vary', 'Origin')
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  }

  if (req.method === 'OPTIONS') {
    if (origin && !allowedOrigins.has(origin)) return res.sendStatus(403)
    return res.sendStatus(204)
  }

  next()
})
app.use(express.json({ limit: '10mb' }))

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isValidState(state) {
  return isRecord(state)
    && Array.isArray(state.films)
    && isRecord(state.diary)
    && Array.isArray(state.lists)
    && Number.isFinite(state.meta)
    && (state.profile === null || isRecord(state.profile))
    && Array.isArray(state.reviews)
    && Array.isArray(state.favorites)
    && Array.isArray(state.memories)
}

function createToken() {
  const payload = Buffer.from(JSON.stringify({ expiresAt: Date.now() + tokenLifetime })).toString('base64url')
  const signature = createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

function hasValidToken(req) {
  const authorization = req.get('authorization') || ''
  const [scheme, token, extra] = authorization.split(' ')
  if (scheme !== 'Bearer' || !token || extra) return false

  const [payload, signature, trailing] = token.split('.')
  if (!payload || !signature || trailing) return false

  const expected = createHmac('sha256', SESSION_SECRET).update(payload).digest()
  const provided = Buffer.from(signature, 'base64url')
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) return false

  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    return Number.isFinite(claims.expiresAt) && claims.expiresAt > Date.now()
  } catch {
    return false
  }
}

function isRateLimited(ip) {
  const now = Date.now()
  const attempt = loginAttempts.get(ip)
  if (!attempt || now - attempt.startedAt >= loginWindow) {
    loginAttempts.set(ip, { count: 0, startedAt: now })
    return false
  }
  return attempt.count >= maxLoginAttempts
}

function recordLoginFailure(ip) {
  const attempt = loginAttempts.get(ip)
  if (attempt) attempt.count += 1
  else loginAttempts.set(ip, { count: 1, startedAt: Date.now() })
}

async function readSharedState() {
  const result = await pool.query('SELECT payload, updated_at FROM shared_site_state WHERE id = 1')
  return result.rows[0] || null
}

app.get('/api/health', async (_req, res) => {
  await pool.query('SELECT 1')
  res.json({ status: 'ok' })
})

app.get('/api/state', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  const row = await readSharedState()
  if (!row) return res.json({ hasData: false, state: null })

  const state = hasValidToken(req)
    ? row.payload
    : { ...row.payload, memories: row.payload.memories.filter(memory => !memory.privada) }

  res.json({ hasData: true, state, updatedAt: row.updated_at })
})

app.post('/api/auth/login', async (req, res) => {
  const ip = req.ip || 'unknown'
  if (isRateLimited(ip)) return res.status(429).json({ error: 'Muitas tentativas. Tente novamente mais tarde.' })

  const password = req.body?.password
  if (typeof password !== 'string' || password.length === 0 || password.length > 1024) {
    recordLoginFailure(ip)
    return res.status(401).json({ error: 'Senha incorreta.' })
  }

  const candidateDigest = scryptSync(password, SESSION_SECRET, 64)
  if (!timingSafeEqual(candidateDigest, passwordDigest)) {
    recordLoginFailure(ip)
    return res.status(401).json({ error: 'Senha incorreta.' })
  }

  loginAttempts.delete(ip)
  const row = await readSharedState()
  res.setHeader('Cache-Control', 'no-store')
  res.json({
    token: createToken(),
    hasData: Boolean(row),
    state: row?.payload ?? null,
    updatedAt: row?.updated_at ?? null
  })
})

app.put('/api/state', async (req, res) => {
  if (!hasValidToken(req)) return res.status(401).json({ error: 'Autenticação expirada. Entre novamente.' })

  const state = req.body?.state
  if (!isValidState(state)) return res.status(400).json({ error: 'Os dados recebidos estão inválidos.' })

  const result = await pool.query(
    `INSERT INTO shared_site_state (id, payload, updated_at)
     VALUES (1, $1::jsonb, NOW())
     ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
     RETURNING updated_at`,
    [JSON.stringify(state)]
  )

  res.json({ saved: true, updatedAt: result.rows[0].updated_at })
})

app.use((error, _req, res, _next) => {
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Os dados excedem o limite de envio.' })
  }
  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'O conteúdo enviado não é JSON válido.' })
  }

  console.error('API request failed:', error)
  res.status(500).json({ error: 'Erro interno ao acessar os dados compartilhados.' })
})

await pool.query(`
  CREATE TABLE IF NOT EXISTS shared_site_state (
    id smallint PRIMARY KEY CHECK (id = 1),
    payload jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT NOW()
  )
`)

const port = Number(process.env.PORT) || 3001
const server = app.listen(port, '0.0.0.0', () => {
  console.log(`Cinepédia API listening on port ${port}`)
})

async function shutdown() {
  server.close()
  await pool.end()
}

process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
