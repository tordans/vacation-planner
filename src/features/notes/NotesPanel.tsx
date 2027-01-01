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
      className="flex h-full flex-col bg-white shadow-xl ring-1 ring-zinc-200 lg:shadow-none dark:bg-zinc-900 dark:ring-white/10"
    >
      <div className="flex items-center justify-between gap-3 border-b border-zinc-200 px-4 py-3 dark:border-white/10">
        <h2 id="notes-title" className="text-base font-semibold">
          Notizen
        </h2>
        <button
          type="button"
          aria-label="Notizen schließen"
          className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-sky-600 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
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
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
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
            <summary className="cursor-pointer text-sm font-medium text-zinc-600 select-none hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">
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
    <li className="group flex gap-3 rounded-md px-2 py-2 hover:bg-zinc-50 dark:hover:bg-white/5">
      <input
        type="checkbox"
        aria-label={note.done ? `${note.title} wieder öffnen` : `${note.title} erledigt`}
        checked={note.done}
        disabled={readOnly}
        onChange={() => onCommit(updateNote(plan, note.id, { done: !note.done }))}
        className="mt-0.5 size-4 shrink-0 rounded border-zinc-300 text-sky-700 focus:ring-sky-600 dark:border-white/15 dark:bg-white/5 dark:checked:border-transparent dark:checked:bg-sky-600 dark:focus:ring-offset-zinc-900"
      />
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            'text-sm font-medium break-words',
            note.done &&
              'text-zinc-500 dark:text-zinc-400 line-through decoration-zinc-400 dark:decoration-zinc-500',
          )}
        >
          {note.title}
        </p>
        {note.text && (
          <p
            className={cn(
              'mt-0.5 text-sm break-words whitespace-pre-wrap',
              note.done ? 'text-zinc-400 dark:text-zinc-500' : 'text-zinc-600 dark:text-zinc-400',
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
          className="self-start rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-sky-600 dark:text-zinc-500 dark:hover:bg-white/10 dark:hover:text-white"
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
        className="font-medium text-sky-700 underline underline-offset-2 hover:text-sky-900 dark:text-sky-400 dark:hover:text-sky-300"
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
      className="space-y-2 rounded-md bg-zinc-50 p-3 ring-1 ring-zinc-200 dark:bg-white/5 dark:ring-white/10"
      onSubmit={(event) => {
        event.preventDefault()
        if (!title.trim()) return
        onSave({ title: title.trim(), text: text.trim() })
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onCancel()
      }}
    >
      <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
        Titel
        <input
          autoFocus
          maxLength={120}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className={cn(inputClass, 'mt-1')}
        />
      </label>
      <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
        Beschreibung
        <textarea
          rows={4}
          maxLength={2000}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className={cn(inputClass, 'mt-1')}
        />
      </label>
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Links als <code>[Text](https://…)</code> oder einfach die Adresse einfügen.
      </p>
      <div className="flex items-center gap-2">
        <button type="submit" className={primaryButtonClass} disabled={!title.trim()}>
          Speichern
        </button>
        <button
          type="button"
          className="h-9 rounded-md px-3 text-sm font-medium text-zinc-700 hover:bg-zinc-200 dark:text-zinc-300 dark:hover:bg-white/15"
          onClick={onCancel}
        >
          Abbrechen
        </button>
        <button
          type="button"
          aria-label="Notiz löschen"
          className="ml-auto rounded-md p-2 text-zinc-500 hover:bg-red-50 hover:text-red-800 focus-visible:outline-2 focus-visible:outline-sky-600 dark:text-zinc-400 dark:hover:bg-red-400/10 dark:hover:text-red-300"
          onClick={onDelete}
        >
          <TrashIcon className="size-4" />
        </button>
      </div>
    </form>
  )
}
