import { TrashIcon } from '@heroicons/react/20/solid'
import { useState } from 'react'
import { inputClass } from '@/components/ui/classes'
import { DateRangeField } from '@/components/ui/DateRangeField'
import { rangeProblem } from './poll-data'
import { MAX_DAY, MIN_DAY, type PollRange } from './poll-schema'

type RangeRowProps = {
  range: PollRange
  onChange: (input: Pick<PollRange, 'name' | 'start' | 'end'>) => void
  onRemove: () => void
}

/**
 * Edits one range. The fields are drafts until focus leaves the row; a draft that is not valid
 * stays on screen with the reason. The parent re-keys the row when the range changes.
 */
export function RangeRow({ range, onChange, onRemove }: RangeRowProps) {
  const [draft, setDraft] = useState({ name: range.name, start: range.start, end: range.end })
  const problem = rangeProblem(draft)

  return (
    <li
      className="space-y-1"
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget)) return
        const changed =
          draft.name !== range.name || draft.start !== range.start || draft.end !== range.end
        if (changed && problem === null) onChange(draft)
      }}
    >
      <div className="grid grid-cols-2 items-center gap-2 sm:grid-cols-[1fr_16rem_auto]">
        <input
          aria-label="Bezeichnung"
          maxLength={80}
          value={draft.name}
          onChange={(event) => setDraft({ ...draft, name: event.target.value })}
          className={`${inputClass} col-span-2 sm:col-span-1`}
        />
        <DateRangeField
          aria-label={`Zeitraum (${range.name})`}
          className="col-span-2 sm:col-span-1"
          start={draft.start}
          end={draft.end}
          minValue={MIN_DAY}
          maxValue={MAX_DAY}
          onChange={(dates) => setDraft({ ...draft, ...dates })}
        />
        <button
          type="button"
          aria-label={`${range.name} entfernen`}
          className="col-start-2 justify-self-end rounded-md p-2 text-zinc-500 hover:bg-red-50 hover:text-red-800 focus-visible:outline-2 focus-visible:outline-sky-600 sm:col-start-auto dark:text-zinc-400 dark:hover:bg-red-400/10 dark:hover:text-red-300"
          onClick={onRemove}
        >
          <TrashIcon className="size-4" />
        </button>
      </div>
      {problem && (
        <p role="alert" className="text-xs text-red-800 dark:text-red-300">
          {problem} Die Änderung ist noch nicht im Link.
        </p>
      )}
    </li>
  )
}
