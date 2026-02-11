import { useEffect, useMemo, useState } from 'react'

function App() {
  const WORD_LIMIT = 1000

  const [notes, setNotes] = useState([])
  const [mode, setMode] = useState('list') // 'list' | 'edit'
  const [editingId, setEditingId] = useState(null) // null means "new"

  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [authorName, setAuthorName] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError('')
      try {
        const res = await fetch('/api/notes')
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data?.error || 'Failed to load notes.')
        if (!cancelled) setNotes(Array.isArray(data?.notes) ? data.notes : [])
      } catch (e) {
        if (!cancelled) setError(e?.message || 'Failed to load notes.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [])

  const wordCount = useMemo(() => {
    const trimmed = content.trim()
    if (!trimmed) return 0
    return trimmed.split(/\s+/).filter(Boolean).length
  }, [content])

  const overLimit = wordCount > WORD_LIMIT
  const canSave = title.trim().length > 0 && content.trim().length > 0 && !overLimit

  function startNewNote() {
    setEditingId(null)
    setTitle('')
    setContent('')
    setAuthorName('')
    setMode('edit')
  }

  function startEdit(noteId) {
    const n = notes.find((x) => x.id === noteId)
    if (!n) return
    setEditingId(n.id)
    setTitle(n.title ?? '')
    setContent(n.content ?? '')
    setAuthorName(n.authorName ?? '')
    setMode('edit')
  }

  function cancelEdit() {
    setMode('list')
    setEditingId(null)
    setTitle('')
    setContent('')
    setAuthorName('')
  }

  function saveNote() {
    if (!canSave) return

    const cleanTitle = title.trim()
    const cleanContent = content.trim()
    const cleanAuthor = authorName.trim()

    setError('')
    ;(async () => {
      try {
        if (editingId) {
          const res = await fetch(`/api/notes/${editingId}`, {
            method: 'PUT',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ title: cleanTitle, content: cleanContent, authorName: cleanAuthor }),
          })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) throw new Error(data?.error || 'Failed to update note.')
          setNotes((prev) => prev.map((n) => (n.id === editingId ? data.note : n)))
        } else {
          const res = await fetch('/api/notes', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ title: cleanTitle, content: cleanContent, authorName: cleanAuthor }),
          })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) throw new Error(data?.error || 'Failed to create note.')
          setNotes((prev) => [data.note, ...prev])
        }

        setMode('list')
        setEditingId(null)
        setTitle('')
        setContent('')
        setAuthorName('')
      } catch (e) {
        setError(e?.message || 'Failed to save note.')
      }
    })()
  }

  function deleteNote(noteId) {
    const n = notes.find((x) => x.id === noteId)
    if (!n) return
    const ok = window.confirm(`Delete "${n.title}" permanently?`)
    if (!ok) return

    setError('')
    ;(async () => {
      try {
        const res = await fetch(`/api/notes/${noteId}`, { method: 'DELETE' })
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          throw new Error(data?.error || 'Failed to delete note.')
        }
        setNotes((prev) => prev.filter((x) => x.id !== noteId))
        if (editingId === noteId) cancelEdit()
      } catch (e) {
        setError(e?.message || 'Failed to delete note.')
      }
    })()
  }

  return (
    <div className="min-h-full bg-slate-950 text-slate-100">
      <div className="mx-auto w-full max-w-5xl px-4 py-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Rant Hub</h1>
            <p className="text-sm text-slate-300">
              A hub where people can rant without judgement
            </p>
          </div>

          {mode === 'list' ? (
            <button
              type="button"
              onClick={startNewNote}
              className="inline-flex items-center justify-center rounded-lg bg-indigo-500 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-400 active:bg-indigo-600"
            >
              Write note
            </button>
          ) : null}
        </div>

        {error ? (
          <div className="mt-6 rounded-xl border border-rose-900/60 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        ) : null}

        {mode === 'edit' ? (
          <div className="mt-8 rounded-2xl border border-slate-800 bg-slate-900/40 p-5 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="w-full">
                <label className="text-xs font-medium text-slate-300">
                  Title
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Give your note a title…"
                  className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                  maxLength={120}
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="rounded-lg border border-slate-800 bg-transparent px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveNote}
                  disabled={!canSave}
                  className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Save note
                </button>
              </div>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-300">
                  Note (up to {WORD_LIMIT} words)
                </label>
                <div
                  className={[
                    'text-xs tabular-nums',
                    overLimit ? 'text-rose-400' : 'text-slate-400',
                  ].join(' ')}
                >
                  {wordCount}/{WORD_LIMIT}
                </div>
              </div>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your note here…"
                className="mt-1 min-h-[260px] w-full resize-y rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              {overLimit ? (
                <p className="mt-2 text-sm text-rose-300">
                  Your note is over the 1000 word limit. Please shorten it to
                  save.
                </p>
              ) : null}
              <div className="mt-4">
                <label className="text-xs font-medium text-slate-300">
                  Your name (optional)
                </label>
                <input
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Add your name so people know who ranted…"
                  className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                  maxLength={60}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-8">
            {loading ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-8 text-center">
                <p className="text-sm text-slate-300">Loading notes…</p>
              </div>
            ) : notes.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-8 text-center">
                <p className="text-sm text-slate-300">
                  No notes yet. Click <span className="font-medium">Write note</span>{' '}
                  to create your first one.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {notes.map((n) => (
                  <div
                    key={n.id}
                    className="group rounded-2xl border border-slate-800 bg-slate-900/30 p-5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate text-base font-semibold text-slate-100">
                          {n.title}
                        </div>
                        <div className="mt-1 line-clamp-3 text-sm text-slate-300">
                          {n.content}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3">
                      <div className="text-xs text-slate-400">
                        {n.authorName ? (
                          <>
                            Posted by <span className="font-medium text-slate-200">{n.authorName}</span>
                          </>
                        ) : (
                          <>Posted by Anonymous</>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(n.id)}
                          className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteNote(n.id)}
                          className="rounded-lg bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default App
