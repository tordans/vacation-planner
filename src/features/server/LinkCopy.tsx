import { CheckIcon, ClipboardDocumentIcon } from '@heroicons/react/20/solid'
import { useId, useState } from 'react'
import { buttonClass } from '@/components/ui/classes'
import { calendarLinkForKey, linkForKey } from './key-hash'

type CopyState = 'idle' | 'copied' | 'failed'

/** A link that is shown once: readonly field, so it can also be selected by hand, and a copy button. */
export function LinkCopy({
  label,
  planKey,
  isCalendar = false,
}: {
  label: string
  planKey: string
  /** The calendar feed link instead of the plan link. */
  isCalendar?: boolean
}) {
  const id = useId()
  const [copy, setCopy] = useState<CopyState>('idle')
  const link = (isCalendar ? calendarLinkForKey : linkForKey)(planKey, window.location.origin)

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link)
      setCopy('copied')
    } catch {
      setCopy('failed')
    }
  }

  return (
    <div className="space-y-1.5 text-left">
      <label htmlFor={id} className="block text-sm font-medium text-zinc-900 dark:text-white">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          readOnly
          value={link}
          onFocus={(event) => event.currentTarget.select()}
          className="block min-w-0 flex-1 rounded-md border-zinc-300 font-mono text-xs shadow-xs focus:border-sky-600 focus:ring-sky-600 dark:border-white/15 dark:bg-white/5 dark:focus:border-sky-500"
        />
        <button type="button" className={buttonClass} onClick={() => void copyLink()}>
          {copy === 'copied' ? (
            <CheckIcon className="size-4 text-green-700 dark:text-green-400" />
          ) : (
            <ClipboardDocumentIcon className="size-4 text-zinc-500 dark:text-zinc-400" />
          )}
          {copy === 'copied' ? 'Kopiert' : 'Kopieren'}
        </button>
      </div>
      {copy === 'failed' && (
        <p role="status" className="text-xs text-red-800 dark:text-red-300">
          Kopieren hat nicht geklappt. Markiere den Link und kopiere ihn von Hand.
        </p>
      )}
    </div>
  )
}
