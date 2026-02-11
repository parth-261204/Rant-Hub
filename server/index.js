import express from 'express'
import { readNotes, writeNotes } from './storage.js'

const app = express()
app.use(express.json({ limit: '64kb' }))

const WORD_LIMIT = 1000

function countWords(text) {
  const trimmed = String(text ?? '').trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).filter(Boolean).length
}

function validateNotePayload(body) {
  const title = String(body?.title ?? '').trim()
  const content = String(body?.content ?? '').trim()
  const authorName = String(body?.authorName ?? '').trim()
  const words = countWords(content)

  if (!title) return { ok: false, message: 'Title is required.' }
  if (!content) return { ok: false, message: 'Content is required.' }
  if (words > WORD_LIMIT)
    return { ok: false, message: `Note exceeds ${WORD_LIMIT} words.` }

  return { ok: true, title, content, authorName }
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true })
})

app.get('/api/notes', async (_req, res) => {
  const notes = await readNotes()
  res.json({ notes })
})

app.post('/api/notes', async (req, res) => {
  const v = validateNotePayload(req.body)
  if (!v.ok) return res.status(400).json({ error: v.message })

  const now = Date.now()
  const id =
    globalThis.crypto?.randomUUID?.() ?? `${now}-${Math.random().toString(16).slice(2)}`

  const notes = await readNotes()
  const newNote = {
    id,
    title: v.title,
    content: v.content,
    authorName: v.authorName,
    createdAt: now,
    updatedAt: now,
  }
  notes.unshift(newNote)
  await writeNotes(notes)
  res.status(201).json({ note: newNote })
})

app.put('/api/notes/:id', async (req, res) => {
  const v = validateNotePayload(req.body)
  if (!v.ok) return res.status(400).json({ error: v.message })

  const id = req.params.id
  const notes = await readNotes()
  const idx = notes.findIndex((n) => n.id === id)
  if (idx === -1) return res.status(404).json({ error: 'Note not found.' })

  const now = Date.now()
  const updated = {
    ...notes[idx],
    title: v.title,
    content: v.content,
    authorName: v.authorName,
    updatedAt: now,
  }
  notes[idx] = updated
  await writeNotes(notes)
  res.json({ note: updated })
})

app.delete('/api/notes/:id', async (req, res) => {
  const id = req.params.id
  const notes = await readNotes()
  const next = notes.filter((n) => n.id !== id)
  if (next.length === notes.length) return res.status(404).json({ error: 'Note not found.' })

  await writeNotes(next)
  res.status(204).end()
})

const PORT = Number(process.env.PORT ?? 5174)
app.listen(PORT, () => {
  console.log(`Notes API listening on http://localhost:${PORT}`)
})

