import { TrashIcon } from '@heroicons/react/20/solid'
import { DateRangeDisplay } from '@/components/ui/DateDisplay'
import { DateRangeField } from '@/components/ui/DateRangeField'
import { DraftInput } from '@/components/ui/DraftInput'
import type { Calendar } from '@/features/holidays/periods'
import { rangeCost } from '@/features/plan/leave-account'
import {
  addEntry,
  ANY_DAY,
  blockersFor,
  type DayRange,
  householdOfAbsence,
  middleOf,
  movableWindow,
  removeAbsence,
  removeEntry,
  removePersonalLeave,
  setEntryStatus,
  splitEntry,
  toggleCarer,
  updateAbsence,
  updateEntry,
  updatePersonalLeave,
} from '@/features/plan/plan-actions'
import {
  type Absence,
  carerLabel,
  CARERS,
  type FamilyEntry,
  fixedEntries,
  type Household,
  isParentRole,
  parentLabel,
  type PersonalLeave,
  type Plan,
  type StayKind,
} from '@/features/plan/plan-schema'
import { CARER_STYLES, STAY_STYLES } from '@/features/plan/styles'
import { useNow } from '@/hooks/use-now'
import { cn } from '@/lib/cn'
import { daysBetween, isIsoDay, today } from '@/lib/dates'

const secondaryButtonClass =
  'rounded-md px-3 py-1.5 text-sm font-medium ring-1 ring-zinc-300 dark:ring-white/15 ring-inset hover:bg-zinc-50 dark:hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-sky-600 disabled:opacity-40'

export type Selection = { type: 'family' | 'personal' | 'absence'; id: string }

type GanttEditorProps = {
  plan: Plan
  calendar: Calendar
  selection: Selection | null
  onCommit: (plan: Plan) => void
  onDeselect: () => void
  onSelect: (selection: Selection) => void
  /** View role: show the details of the selected bar, but nothing to change. */
  readOnly: boolean
}

/** Details of the selected bar, shown below the chart. */
export function GanttEditor({
  plan,
  calendar,
  selection,
  onCommit,
  onDeselect,
  onSelect,
  readOnly,
}: GanttEditorProps) {
  const entry =
    selection?.type === 'family'
      ? plan.entries.find((candidate) => candidate.id === selection.id)
      : undefined
  const leave =
    selection?.type === 'personal'
      ? plan.personalLeave.find((candidate) => candidate.id === selection.id)
      : undefined
  const absenceHousehold =
    selection?.type === 'absence' ? householdOfAbsence(selection.id) : undefined
  const household = plan.households.find((candidate) => candidate.id === absenceHousehold)
  const absence = household?.absences.find((candidate) => candidate.id === selection?.id)

  if (readOnly) {
    if (entry) {
      return (
        <ReadOnlyDetails
          key={entry.id}
          title={
            entry.isDiscarded
              ? 'Verworfene Idee'
              : entry.isIdea
                ? 'Idee für die Familie'
                : 'Zeitraum der Familie'
          }
          range={entry}
          facts={[
            ['Art', STAY_STYLES[entry.kind].label],
            ['Ort', entry.place],
            [
              'Betreuung',
              entry.carers.length > 0
                ? entry.carers.map((carer) => carerLabel(plan, carer)).join(', ')
                : 'noch offen',
            ],
            ['Notiz', entry.note],
          ]}
          onDeselect={onDeselect}
        />
      )
    }
    if (leave) {
      return (
        <ReadOnlyDetails
          key={leave.id}
          title={`Eigener Urlaub ${parentLabel(plan, leave.parent)}`}
          range={leave}
          facts={[
            ['Art', STAY_STYLES[leave.kind].label],
            ['Ort', leave.place],
            ['Notiz', leave.note],
          ]}
          onDeselect={onDeselect}
        />
      )
    }
    if (household && absence) {
      return (
        <ReadOnlyDetails
          key={absence.id}
          title={`${household.name || 'Haushalt'} nicht zu Hause`}
          range={absence}
          facts={[
            ['Ort', absence.place],
            ['Notiz', absence.note],
          ]}
          onDeselect={onDeselect}
        />
      )
    }
    return (
      <p className="rounded-lg bg-white p-4 text-sm text-zinc-600 shadow-xs ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:ring-white/10">
        Dies ist die Ansicht zum Nachschauen. Ein Klick auf einen Balken zeigt Ort und Notiz.
      </p>
    )
  }
  if (entry) {
    return (
      <EntryEditor
        key={entry.id}
        plan={plan}
        calendar={calendar}
        entry={entry}
        onCommit={onCommit}
        onDeselect={onDeselect}
        onSelect={onSelect}
      />
    )
  }
  if (leave) {
    return (
      <LeaveEditor
        key={leave.id}
        plan={plan}
        calendar={calendar}
        leave={leave}
        onCommit={onCommit}
        onDeselect={onDeselect}
      />
    )
  }
  if (household && absence) {
    return (
      <AbsenceEditor
        key={absence.id}
        plan={plan}
        household={household}
        absence={absence}
        onCommit={onCommit}
        onDeselect={onDeselect}
      />
    )
  }
  return (
    <p className="rounded-lg bg-white p-4 text-sm text-zinc-600 shadow-xs ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:ring-white/10">
      Ziehe in der Zeile{' '}
      <strong className="font-semibold text-zinc-900 dark:text-white">Wo sind wir</strong> einen
      Zeitraum auf, um ihn zu planen. In den Zeilen der Eltern ziehst du eigenen Urlaub auf. Balken
      lassen sich verschieben und an den Griffen verlängern; ein Klick öffnet die Details. In den
      Zeilen anderer Haushalte trägst du ein, wann sie nicht zu Hause sind.
    </p>
  )
}

type ReadOnlyDetailsProps = {
  title: string
  range: DayRange
  facts: Array<[label: string, value: string]>
  onDeselect: () => void
}

function ReadOnlyDetails({ title, range, facts, onDeselect }: ReadOnlyDetailsProps) {
  return (
    <section className="space-y-3 rounded-lg bg-white p-4 shadow-xs ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-white/10">
      <EditorHeader
        title={title}
        range={range}
        length={daysBetween(range.start, range.end) + 1}
        onDeselect={onDeselect}
      />
      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
        {facts
          .filter(([, value]) => value.trim() !== '')
          .map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="font-medium text-zinc-600 dark:text-zinc-400">{label}</dt>
              <dd className="whitespace-pre-wrap">{value}</dd>
            </div>
          ))}
      </dl>
    </section>
  )
}

type EntryEditorProps = Omit<GanttEditorProps, 'selection' | 'readOnly'> & { entry: FamilyEntry }

function EntryEditor({ plan, calendar, entry, onCommit, onDeselect, onSelect }: EntryEditorProps) {
  // An idea can only become fixed where no other fixed entry is.
  const clashesWithFixed = fixedEntries(plan).some(
    (other) => other.id !== entry.id && other.start <= entry.end && other.end >= entry.start,
  )

  function copyAsIdea() {
    const added = addEntry(plan, entry, true)
    const { id: _id, isIdea: _isIdea, isDiscarded: _isDiscarded, ...fields } = entry
    onCommit(updateEntry(added.plan, added.id, fields))
    onSelect({ type: 'family', id: added.id })
  }

  const now = useNow()
  const length = daysBetween(entry.start, entry.end) + 1
  const window = movableWindow(blockersFor(plan, { row: 'family' }, entry.id), entry, ANY_DAY)

  function changeDates(range: DayRange) {
    if (!isIsoDay(range.start) || !isIsoDay(range.end) || range.start > range.end) return
    if (range.start < window.start || range.end > window.end) return
    onCommit(updateEntry(plan, entry.id, range))
  }

  return (
    <section className="space-y-4 rounded-lg bg-white p-4 shadow-xs ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-white/10">
      <EditorHeader
        title={
          entry.isDiscarded
            ? 'Verworfene Idee'
            : entry.isIdea
              ? 'Idee für die Familie'
              : 'Zeitraum der Familie'
        }
        range={entry}
        length={length}
        onDeselect={onDeselect}
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <DateFields range={entry} window={window} onChange={changeDates} />
        <KindField
          kind={entry.kind}
          onChange={(kind) => onCommit(updateEntry(plan, entry.id, { kind }))}
        />
        <label className="block text-sm font-medium">
          Ort
          <DraftInput
            className="mt-1"
            value={entry.place}
            placeholder={entry.kind === 'away' ? 'z. B. Dänemark' : 'Zuhause'}
            maxLength={60}
            onCommit={(place) => onCommit(updateEntry(plan, entry.id, { place }))}
          />
        </label>
        <label className="block text-sm font-medium sm:col-span-2 lg:col-span-4">
          Notiz
          <DraftInput
            className="mt-1"
            value={entry.note}
            maxLength={120}
            onCommit={(note) => onCommit(updateEntry(plan, entry.id, { note }))}
          />
        </label>
      </div>

      <div>
        <p className="text-sm font-medium">Wer betreut?</p>
        <div className="mt-1 flex flex-wrap gap-2">
          {CARERS.map((carer) => {
            const active = entry.carers.includes(carer)
            return (
              <button
                key={carer}
                type="button"
                aria-pressed={active}
                className={cn(
                  'rounded-full px-3 py-1.5 text-sm font-medium ring-1 ring-inset focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600',
                  active
                    ? cn(CARER_STYLES[carer].bar, 'text-white ring-transparent')
                    : 'bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 ring-zinc-300 dark:ring-white/15 hover:bg-zinc-50 dark:hover:bg-white/5',
                )}
                onClick={() => onCommit(toggleCarer(plan, entry.id, carer))}
              >
                {carerLabel(plan, carer)}
                {isParentRole(carer) && (
                  <span
                    className={cn(
                      'ml-1.5 text-xs',
                      active ? 'text-white/80' : 'text-zinc-400 dark:text-zinc-500',
                    )}
                  >
                    {rangeCost(plan, carer, entry, calendar)} Urlaubstage
                  </span>
                )}
              </button>
            )
          })}
        </div>
        {entry.isDiscarded && (
          <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
            Verworfen: Die Idee bleibt grau zur Erinnerung stehen und zählt nirgends mit, auch nicht
            in Abstimmungen.
          </p>
        )}
        {entry.isIdea && !entry.isDiscarded && (
          <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
            Eine Idee kostet noch keine Urlaubstage und zählt nicht als Betreuung. Die Zahlen
            zeigen, was sie kosten würde.
          </p>
        )}
        {!entry.isIdea && entry.carers.length === 0 && entry.end >= today(now) && (
          <p className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
            Betreuung ist noch offen. Die Ferientage in diesem Zeitraum gelten als ungeplant.
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {entry.isDiscarded ? (
          <button
            type="button"
            className={secondaryButtonClass}
            onClick={() => onCommit(setEntryStatus(plan, entry.id, 'idea'))}
          >
            Wieder aufnehmen
          </button>
        ) : entry.isIdea ? (
          <>
            <button
              type="button"
              disabled={clashesWithFixed}
              className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-semibold text-white hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 disabled:opacity-40 dark:bg-zinc-600 dark:hover:bg-zinc-500"
              onClick={() => onCommit(setEntryStatus(plan, entry.id, 'fixed'))}
            >
              Fest einplanen
            </button>
            <button
              type="button"
              className={secondaryButtonClass}
              onClick={() => onCommit(setEntryStatus(plan, entry.id, 'discarded'))}
            >
              Verwerfen
            </button>
          </>
        ) : (
          <button
            type="button"
            className={secondaryButtonClass}
            onClick={() => onCommit(setEntryStatus(plan, entry.id, 'idea'))}
          >
            Zur Idee machen
          </button>
        )}
        <button type="button" className={secondaryButtonClass} onClick={copyAsIdea}>
          Als weitere Idee kopieren
        </button>
        <button
          type="button"
          disabled={length < 2}
          className={secondaryButtonClass}
          onClick={() => onCommit(splitEntry(plan, entry.id, middleOf(entry)))}
        >
          In der Mitte teilen
        </button>
        <DeleteButton
          onClick={() => {
            onDeselect()
            onCommit(removeEntry(plan, entry.id))
          }}
        />
        {entry.isIdea && !entry.isDiscarded && clashesWithFixed && (
          <p className="w-full text-xs text-zinc-600 dark:text-zinc-400">
            Überschneidet sich mit einem festen Zeitraum. Verschiebe die Idee oder den festen
            Zeitraum, um sie fest einzuplanen.
          </p>
        )}
      </div>
    </section>
  )
}

type LeaveEditorProps = Omit<GanttEditorProps, 'selection' | 'onSelect' | 'readOnly'> & {
  leave: PersonalLeave
}

function LeaveEditor({ plan, calendar, leave, onCommit, onDeselect }: LeaveEditorProps) {
  const length = daysBetween(leave.start, leave.end) + 1
  const window = movableWindow(blockersFor(plan, { row: leave.parent }, leave.id), leave, ANY_DAY)

  function changeDates(range: DayRange) {
    if (!isIsoDay(range.start) || !isIsoDay(range.end) || range.start > range.end) return
    if (range.start < window.start || range.end > window.end) return
    onCommit(updatePersonalLeave(plan, leave.id, range))
  }

  return (
    <section className="space-y-4 rounded-lg bg-white p-4 shadow-xs ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-white/10">
      <EditorHeader
        title={`Eigener Urlaub ${parentLabel(plan, leave.parent)}`}
        range={leave}
        length={length}
        onDeselect={onDeselect}
      />
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Kostet {parentLabel(plan, leave.parent)}{' '}
        <strong className="font-semibold text-zinc-900 dark:text-white">
          {rangeCost(plan, leave.parent, leave, calendar)} Urlaubstage
        </strong>
        . Zählt nicht als Kinderbetreuung.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <DateFields range={leave} window={window} onChange={changeDates} />
        <KindField
          kind={leave.kind}
          onChange={(kind) => onCommit(updatePersonalLeave(plan, leave.id, { kind }))}
        />
        <label className="block text-sm font-medium">
          Ort
          <DraftInput
            className="mt-1"
            value={leave.place}
            maxLength={60}
            onCommit={(place) => onCommit(updatePersonalLeave(plan, leave.id, { place }))}
          />
        </label>
        <label className="block text-sm font-medium sm:col-span-2 lg:col-span-4">
          Notiz
          <DraftInput
            className="mt-1"
            value={leave.note}
            maxLength={120}
            onCommit={(note) => onCommit(updatePersonalLeave(plan, leave.id, { note }))}
          />
        </label>
      </div>
      <DeleteButton
        onClick={() => {
          onDeselect()
          onCommit(removePersonalLeave(plan, leave.id))
        }}
      />
    </section>
  )
}

type AbsenceEditorProps = Omit<
  GanttEditorProps,
  'selection' | 'calendar' | 'onSelect' | 'readOnly'
> & {
  household: Household
  absence: Absence
}

/** Another household is away from home. Information only: no care, no leave, no gaps. */
function AbsenceEditor({ plan, household, absence, onCommit, onDeselect }: AbsenceEditorProps) {
  const name = household.name || 'Haushalt'
  const length = daysBetween(absence.start, absence.end) + 1
  const window = movableWindow(
    blockersFor(plan, { row: household.id }, absence.id),
    absence,
    ANY_DAY,
  )

  function changeDates(range: DayRange) {
    if (!isIsoDay(range.start) || !isIsoDay(range.end) || range.start > range.end) return
    if (range.start < window.start || range.end > window.end) return
    onCommit(updateAbsence(plan, absence.id, range))
  }

  return (
    <section className="space-y-4 rounded-lg bg-white p-4 shadow-xs ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-white/10">
      <EditorHeader
        title={`${name} nicht zu Hause`}
        range={absence}
        length={length}
        onDeselect={onDeselect}
      />
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Nur zur Information: kostet keine Urlaubstage und braucht keine Betreuung.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <DateFields range={absence} window={window} onChange={changeDates} />
        <label className="block text-sm font-medium">
          Ort
          <DraftInput
            className="mt-1"
            value={absence.place}
            placeholder="z. B. Ferienwohnung"
            maxLength={60}
            onCommit={(place) => onCommit(updateAbsence(plan, absence.id, { place }))}
          />
        </label>
        <label className="block text-sm font-medium sm:col-span-2 lg:col-span-4">
          Notiz
          <DraftInput
            className="mt-1"
            value={absence.note}
            maxLength={120}
            onCommit={(note) => onCommit(updateAbsence(plan, absence.id, { note }))}
          />
        </label>
      </div>
      <DeleteButton
        onClick={() => {
          onDeselect()
          onCommit(removeAbsence(plan, absence.id))
        }}
      />
    </section>
  )
}

type EditorHeaderProps = {
  title: string
  range: DayRange
  length: number
  onDeselect: () => void
}

function EditorHeader({ title, range, length, onDeselect }: EditorHeaderProps) {
  return (
    <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h3 className="text-sm font-semibold">
        {title}
        <span className="ml-2 font-normal text-zinc-600 dark:text-zinc-400">
          <DateRangeDisplay start={range.start} end={range.end} /> · {length}{' '}
          {length === 1 ? 'Tag' : 'Tage'}
        </span>
      </h3>
      <button
        type="button"
        className="rounded-md px-2 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-sky-600 dark:text-zinc-400 dark:hover:bg-white/10"
        onClick={onDeselect}
      >
        Schließen
      </button>
    </header>
  )
}

type DateFieldsProps = {
  range: DayRange
  window: DayRange
  onChange: (range: DayRange) => void
}

function DateFields({ range, window, onChange }: DateFieldsProps) {
  return (
    <DateRangeField
      label="Zeitraum"
      className="sm:col-span-2"
      start={range.start}
      end={range.end}
      minValue={window.start}
      maxValue={window.end}
      onChange={onChange}
    />
  )
}

const KINDS: StayKind[] = ['home', 'away']

function KindField({ kind, onChange }: { kind: StayKind; onChange: (kind: StayKind) => void }) {
  return (
    <div>
      <p className="text-sm font-medium">Art</p>
      <div className="mt-1 flex rounded-md shadow-xs">
        {KINDS.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={kind === option}
            className={cn(
              'h-9.5 flex-1 px-3 text-sm font-medium ring-1 ring-inset first:rounded-l-md last:-ml-px last:rounded-r-md focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-sky-600',
              kind === option
                ? cn(STAY_STYLES[option].bar, 'text-white ring-transparent')
                : 'bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 ring-zinc-300 dark:ring-white/15 hover:bg-zinc-50 dark:hover:bg-white/5',
            )}
            onClick={() => onChange(option)}
          >
            {STAY_STYLES[option].label}
          </button>
        ))}
      </div>
    </div>
  )
}

function DeleteButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-red-700 ring-1 ring-red-200 ring-inset hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-600 dark:text-red-400 dark:ring-red-400/20 dark:hover:bg-red-400/10"
      onClick={onClick}
    >
      <TrashIcon className="size-4" />
      Löschen
    </button>
  )
}
