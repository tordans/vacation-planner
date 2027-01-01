import { useId, useState } from 'react'
import { buttonClass, inputClass } from '@/components/ui/classes'
import { DateRangeField } from '@/components/ui/DateRangeField'
import { rangeProblem } from './poll-data'
import { MAX_DAY, MAX_RANGES_PER_SECTION, MIN_DAY, type RangeInput } from './poll-schema'

const EMPTY: RangeInput = { name: '', start: '', end: '' }

type AddRangeFormProps = {
  /** Placeholder for the name, e.g. "Sommerurlaub". */
  namePlaceholder: string
  /** The section has as many ranges as it may hold. */
  full: boolean
  onAdd: (input: RangeInput) => void
}

/** Name and two dates; the button stays off until they make a valid range. */
export function AddRangeForm({ namePlaceholder, full, onAdd }: AddRangeFormProps) {
  const id = useId()
  const [draft, setDraft] = useState(EMPTY)
  const touched = draft.start !== '' && draft.end !== '' && draft.name !== ''
  const problem = full ? `Höchstens ${MAX_RANGES_PER_SECTION} Zeiträume.` : rangeProblem(draft)

  return (
    <form
      className="space-y-1"
      onSubmit={(event) => {
        event.preventDefault()
        if (problem !== null) return
        onAdd(draft)
        setDraft(EMPTY)
      }}
    >
      <div className="grid grid-cols-2 items-end gap-2 sm:grid-cols-[1fr_16rem_auto]">
        <div className="col-span-2 sm:col-span-1">
          <label
            htmlFor={`${id}-name`}
            className="block text-xs font-medium text-zinc-600 dark:text-zinc-400"
          >
            Zeitraum
          </label>
          <input
            id={`${id}-name`}
            maxLength={80}
            placeholder={namePlaceholder}
            value={draft.name}
            onChange={(event) => setDraft({ ...draft, name: event.target.value })}
            className={inputClass}
          />
        </div>
        <DateRangeField
          label="Von – Bis"
          labelClassName="text-xs font-medium text-zinc-600 dark:text-zinc-400"
          className="col-span-2 sm:col-span-1"
          start={draft.start}
          end={draft.end}
          minValue={MIN_DAY}
          maxValue={MAX_DAY}
          onChange={(range) => setDraft({ ...draft, ...range })}
        />
        <button type="submit" className={buttonClass} disabled={problem !== null}>
          Hinzufügen
        </button>
      </div>
      {(full || touched) && problem && (
        <p role="alert" className="text-xs text-red-800 dark:text-red-300">
          {problem}
        </p>
      )}
    </form>
  )
}
