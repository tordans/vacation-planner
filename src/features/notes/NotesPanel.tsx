import { PencilSquareIcon, TrashIcon, XMarkIcon } from '@heroicons/react/20/solid'
import { useState } from 'react'
import { inputClass, primaryButtonClass } from '@/components/ui/classes'
import { addNote, removeNote, updateNote } from '@/features/plan/plan-actions'
import type { Note, Plan } from '@/features/plan/plan-schema'
import { cn } from '@/lib/cn'
import { parseNoteText } from './note-text'

type NotesPanelProps = {
  plan: Plan
  onCommit: (next: Plan) => void
  readOnly: boolean
  onClose: () => void
}

/** Notes not done yet, for the badge on the header button. */
export function openNoteCount(plan: Plan) {
  return plan.notes.filter((note) => !note.done).length
}

/**
 * A small to-do list next to the plan: title, text with links, open or done.
 * Open notes come first in the order they were added; done ones sit below, greyed out.
 */
export function NotesPanel({ plan, onCommit, readOnly, onClose }: NotesPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const open = plan.notes.filter((note) => !note.done)
  const done = plan.notes.filter((note) => note.done)

  return (
    <aside
      aria-labelledby="notes-title"
      className="flex h-full flex-col bg-white shadow-xl ring-1 ring-zinc-200 lg:shadow-none"
    >
      <div className="flex items-center justify-between gap-3 border-b border-zinc-200 px-4 py-3">
        <h2 id="notes-title" className="text-base font-semibold">
          Notizen
        </h2>
        <button
          type="button"
          aria-label="Notizen schließen"
          className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-sky-600"
          onClick={onClose}
        >
          <XMarkIcon className="size-5" />
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {!readOnly && (
          <AddNoteForm
            onAdd={(title) => {
              const next = addNote(plan, { title, text: '' })
              onCommit(next)
              setEditingId(next.notes.at(-1)!.id)
            }}
          />
        )}

        {plan.notes.length === 0 && (
          <p className="text-sm text-zinc-600">
            Noch keine Notizen. Halte hier Ideen und Erledigungen fest, z. B. „Ferienbetreuung
            anmelden“ mit Link zur Anmeldung.
          </p>
        )}

        {open.length > 0 && (
          <ul className="space-y-2">
            {open.map((note) => (
              <NoteItem
                key={note.id}
                note={note}
                plan={plan}
                onCommit={onCommit}
                readOnly={readOnly}
                isEditing={editingId === note.id}
                onEdit={(editing) => setEditingId(editing ? note.id : null)}
              />
            ))}
          </ul>
        )}

        {done.length > 0 && (
          <details className="group" open={open.length === 0}>
            <summary className="cursor-pointer text-sm font-medium text-zinc-600 select-none hover:text-zinc-900">
              Erledigt ({done.length})
            </summary>
            <ul className="mt-2 space-y-2">
              {done.map((note) => (
                <NoteItem
                  key={note.id}
                  note={note}
                  plan={plan}
                  onCommit={onCommit}
                  readOnly={readOnly}
                  isEditing={editingId === note.id}
                  onEdit={(editing) => setEditingId(editing ? note.id : null)}
                />
              ))}
            </ul>
          </details>
        )}
      </div>
    </aside>
  )
}

function AddNoteForm({ onAdd }: { onAdd: (title: string) => void }) {
  const [title, setTitle] = useState('')
  return (
    <form
      className="flex gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        const trimmed = title.trim()
        if (!trimmed) return
        onAdd(trimmed)
        setTitle('')
      }}
    >
      <input
        aria-label="Neue Notiz"
        placeholder="Neue Notiz …"
        maxLength={120}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        className={inputClass}
      />
      <button type="submit" className={primaryButtonClass} disabled={!title.trim()}>
        Hinzufügen
      </button>
    </form>
  )
}

type NoteItemProps = {
  note: Note
  plan: Plan
  onCommit: (next: Plan) => void
  readOnly: boolean
  isEditing: boolean
  onEdit: (editing: boolean) => void
}

function NoteItem({ note, plan, onCommit, readOnly, isEditing, onEdit }: NoteItemProps) {
  if (isEditing && !readOnly) {
    return (
      <li>
        <NoteForm
          note={note}
          onSave={(fields) => {
            onCommit(updateNote(plan, note.id, fields))
            onEdit(false)
          }}
          onCancel={() => onEdit(false)}
          onDelete={() => {
            onCommit(removeNote(plan, note.id))
            onEdit(false)
          }}
        />
      </li>
    )
  }

  return (
    <li className="group flex gap-3 rounded-md px-2 py-2 hover:bg-zinc-50">
      <input
        type="checkbox"
        aria-label={note.done ? `${note.title} wieder öffnen` : `${note.title} erledigt`}
        checked={note.done}
        disabled={readOnly}
        onChange={() => onCommit(updateNote(plan, note.id, { done: !note.done }))}
        className="mt-0.5 size-4 shrink-0 rounded border-zinc-300 text-sky-700 focus:ring-sky-600"
      />
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            'text-sm font-medium break-words',
            note.done && 'text-zinc-500 line-through decoration-zinc-400',
          )}
        >
          {note.title}
        </p>
        {note.text && (
          <p
            className={cn(
              'mt-0.5 text-sm break-words whitespace-pre-wrap',
              note.done ? 'text-zinc-400' : 'text-zinc-600',
            )}
          >
            <NoteText text={note.text} />
          </p>
        )}
      </div>
      {!readOnly && (
        <button
          type="button"
          aria-label={`${note.title} bearbeiten`}
          className="self-start rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-sky-600"
          onClick={() => onEdit(true)}
        >
          <PencilSquareIcon className="size-4" />
        </button>
      )}
    </li>
  )
}

function NoteText({ text }: { text: string }) {
  return parseNoteText(text).map((part, index) =>
    part.type === 'link' ? (
      <a
        key={index}
        href={part.href}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-sky-700 underline underline-offset-2 hover:text-sky-900"
      >
        {part.text}
      </a>
    ) : (
      <span key={index}>{part.text}</span>
    ),
  )
}

type NoteFormProps = {
  note: Note
  onSave: (fields: Pick<Note, 'title' | 'text'>) => void
  onCancel: () => void
  onDelete: () => void
}

function NoteForm({ note, onSave, onCancel, onDelete }: NoteFormProps) {
  const [title, setTitle] = useState(note.title)
  const [text, setText] = useState(note.text)
  return (
    <form
      className="space-y-2 rounded-md bg-zinc-50 p-3 ring-1 ring-zinc-200"
      onSubmit={(event) => {
        event.preventDefault()
        if (!title.trim()) return
        onSave({ title: title.trim(), text: text.trim() })
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onCancel()
      }}
    >
      <label className="block text-xs font-medium text-zinc-700">
        Titel
        <input
          autoFocus
          maxLength={120}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className={cn(inputClass, 'mt-1')}
        />
      </label>
      <label className="block text-xs font-medium text-zinc-700">
        Beschreibung
        <textarea
          rows={4}
          maxLength={2000}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className={cn(inputClass, 'mt-1')}
        />
      </label>
      <p className="text-xs text-zinc-500">
        Links als <code>[Text](https://…)</code> oder einfach die Adresse einfügen.
      </p>
      <div className="flex items-center gap-2">
        <button type="submit" className={primaryButtonClass} disabled={!title.trim()}>
          Speichern
        </button>
        <button
          type="button"
          className="h-9 rounded-md px-3 text-sm font-medium text-zinc-700 hover:bg-zinc-200"
          onClick={onCancel}
        >
          Abbrechen
        </button>
        <button
          type="button"
          aria-label="Notiz löschen"
          className="ml-auto rounded-md p-2 text-zinc-500 hover:bg-red-50 hover:text-red-800 focus-visible:outline-2 focus-visible:outline-sky-600"
          onClick={onDelete}
        >
          <TrashIcon className="size-4" />
        </button>
      </div>
    </form>
  )
}
