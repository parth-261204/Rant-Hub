import fs from 'node:fs/promises'
import path from 'node:path'

const DATA_DIR = path.join(process.cwd(), 'server', 'data')
const NOTES_FILE = path.join(DATA_DIR, 'notes.json')

async function ensureDataFile() {
  await fs.mkdir(DATA_DIR, { recursive: true })
  try {
    await fs.access(NOTES_FILE)
  } catch {
    await fs.writeFile(NOTES_FILE, '[]', 'utf8')
  }
}

export async function readNotes() {
  await ensureDataFile()
  const raw = await fs.readFile(NOTES_FILE, 'utf8')
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export async function writeNotes(notes) {
  await ensureDataFile()
  await fs.writeFile(NOTES_FILE, JSON.stringify(notes, null, 2), 'utf8')
}

