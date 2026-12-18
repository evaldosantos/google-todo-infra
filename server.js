import express from 'express'
import cookieParser from 'cookie-parser'
import crypto from 'node:crypto'
import { OAuth2Client } from 'google-auth-library'

const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = process.env
const TASKS = 'https://tasks.googleapis.com/tasks/v1'
const sessions = new Map()

const app = express()
app.use(express.json())
app.use(cookieParser())

app.post('/api/auth/google', async (req, res) => {
  const client = new OAuth2Client(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, 'postmessage')
  const { tokens } = await client.getToken(req.body.code)
  client.setCredentials(tokens)

  const sid = crypto.randomUUID()
  sessions.set(sid, client)
  res.cookie('sid', sid, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 30 * 24 * 60 * 60 * 1000,
  })
  res.json({ ok: true })
})

function auth(req, res, next) {
  const client = sessions.get(req.cookies.sid)
  if (!client) return res.status(401).json({ error: 'não logado' })
  req.google = client
  next()
}

app.get('/api/auth/me', auth, (req, res) => res.json({ ok: true }))

app.get('/api/lists', auth, async (req, res) => {
  const r = await req.google.request({ url: `${TASKS}/users/@me/lists` })
  res.json(r.data)
})

app.get('/api/lists/:id/tasks', auth, async (req, res) => {
  const id = encodeURIComponent(req.params.id)
  const r = await req.google.request({ url: `${TASKS}/lists/${id}/tasks` })
  res.json(r.data)
})

app.post('/api/auth/logout', (req, res) => {
  sessions.delete(req.cookies.sid)
  res.clearCookie('sid')
  res.json({ ok: true })
})

app.listen(3000, () => console.log('Running http://localhost:3000'))