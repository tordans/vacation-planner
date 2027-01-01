import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react'
import { PlusIcon, TrashIcon } from '@heroicons/react/20/solid'
import { useState } from 'react'
import { DateRangeField } from '@/components/ui/DateRangeField'
import { DraftInput } from '@/components/ui/DraftInput'
import { PortalHost } from '@/components/ui/PortalHost'
import { FEDERAL_STATES } from '@/features/holidays/federal-states'
import {
  addAbsence,
  addHousehold,
  removeAbsence,
  removeHousehold,
  touchesYear,
  updateAbsence,
  updateHousehold,
} from '@/features/plan/plan-actions'
import type { Absence, Household, HouseholdId, Plan } from '@/features/plan/plan-schema'
import { cn } from '@/lib/cn'
import { isIsoDay, today, yearOf } from '@/lib/dates'

type HouseholdsDialogProps = {
  open: boolean
  onClose: () => void
  plan: Plan
  year: number
  onCommit: (plan: Plan) => void
}

const fieldClass =
  'block w-full rounded-md border-zinc-300 dark:border-white/15 text-sm shadow-xs focus:border-sky-600 dark:bg-white/5 dark:focus:border-sky-500 focus:ring-sky-600 disabled:bg-zinc-50 dark:disabled:bg-white/2.5 disabled:text-zinc-400 dark:disabled:text-zinc-500'
const iconButtonClass =
  'inline-flex size-9 shrink-0 items-center justify-center rounded-md text-zinc-500 dark:text-zinc-400 ring-1 ring-zinc-300 dark:ring-white/15 ring-inset hover:bg-zinc-50 dark:hover:bg-white/5 hover:text-zinc-900 dark:hover:text-white focus-visible:outline-2 focus-visible:outline-sky-600'

type AbsenceDraft = { place: string; start: string; end: string }
type HouseholdDraft = { name: string; federalState: string }

const EMPTY_ABSENCE: AbsenceDraft = { place: '', start: '', end: '' }
const EMPTY_HOUSEHOLD: HouseholdDraft = { name: '', federalState: '' }

/** A filled-in "new absence" row as a range, or null while it has no valid dates. */
function absenceRange(draft: AbsenceDraft) {
  const end = draft.end || draft.start
  return isIsoDay(draft.start) && isIsoDay(end) && draft.start <= end
    ? { start: draft.start, end }
    : null
}

function withAbsence(plan: Plan, householdId: HouseholdId, draft: AbsenceDraft) {
  const range = absenceRange(draft)
  if (!range) return plan
  const added = addAbsence(plan, householdId, range)
  const place = draft.place.trim()
  return place ? updateAbsence(added.plan, added.id, { place }) : added.plan
}

/** Other households next to our plan, for information only: name, federal state, absences. */
export function HouseholdsDialog({ open, onClose, plan, year, onCommit }: HouseholdsDialogProps) {
  // The "new …" rows live here, so closing the dialog saves them like the existing rows.
  const [absenceDrafts, setAbsenceDrafts] = useState<Partial<Record<HouseholdId, AbsenceDraft>>>({})
  const [householdDraft, setHouseholdDraft] = useState<HouseholdDraft>(EMPTY_HOUSEHOLD)

  function close() {
    let next = plan
    for (const household of plan.households) {
      const draft = absenceDrafts[household.id]
      if (draft) next = withAbsence(next, household.id, draft)
    }
    const name = householdDraft.name.trim()
    if (name) {
      next = addHousehold(next, { name, federalState: householdDraft.federalState || null }).plan
    }
    if (next !== plan) onCommit(next)
    setAbsenceDrafts({})
    setHouseholdDraft(EMPTY_HOUSEHOLD)
    onClose()
  }

  return (
    <Dialog open={open} onClose={close} className="relative z-40">
      <DialogBackdrop
        transition
        className="fixed inset-0 bg-zinc-950/30 transition duration-150 data-closed:opacity-0 dark:bg-zinc-950/70"
      />
      <div className="fixed inset-0 overflow-y-auto p-4">
        <div className="flex min-h-full items-start justify-center">
          <DialogPanel
            transition
            className="w-full max-w-3xl space-y-6 rounded-xl bg-white p-6 shadow-xl transition duration-150 data-closed:scale-95 data-closed:opacity-0 dark:bg-zinc-900 dark:ring-1 dark:ring-white/10"
          >
            <PortalHost>
              <div>
                <DialogTitle className="text-lg font-semibold">Andere Haushalte</DialogTitle>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                  Diese Haushalte werden neben deinem Plan als Information angezeigt, zum Beispiel
                  wenn die Großeltern Schulferien haben oder die Cousinen verreist sind. Sie
                  brauchen keine Betreuung und kosten keine Urlaubstage. Alle Angaben werden wie der
                  Plan gemeinsam gespeichert.
                </p>
              </div>

              {plan.households.length === 0 && (
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  Noch keine anderen Haushalte angelegt.
                </p>
              )}
              {plan.households.map((household) => (
                <HouseholdSection
                  key={household.id}
                  household={household}
                  plan={plan}
                  year={year}
                  onCommit={onCommit}
                  draft={absenceDrafts[household.id] ?? EMPTY_ABSENCE}
                  onDraft={(draft) => setAbsenceDrafts({ ...absenceDrafts, [household.id]: draft })}
                  onRemove={() => {
                    // Ids are positional: drafts of later households would point to the wrong one.
                    setAbsenceDrafts({})
                    onCommit(removeHousehold(plan, household.id))
                  }}
                />
              ))}

              <AddHouseholdForm
                draft={householdDraft}
                onDraft={setHouseholdDraft}
                onAdd={(household) => {
                  onCommit(addHousehold(plan, household).plan)
                  setHouseholdDraft(EMPTY_HOUSEHOLD)
                }}
              />

              <div className="flex justify-end">
                <button
                  type="button"
                  className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:bg-zinc-600 dark:hover:bg-zinc-500"
                  onClick={close}
                >
                  Fertig
                </button>
              </div>
            </PortalHost>
          </DialogPanel>
        </div>
      </div>
    </Dialog>
  )
}

type HouseholdSectionProps = {
  household: Household
  plan: Plan
  year: number
  onCommit: (plan: Plan) => void
  draft: AbsenceDraft
  onDraft: (draft: AbsenceDraft) => void
  onRemove: () => void
}

function HouseholdSection({
  household,
  plan,
  year,
  onCommit,
  draft,
  onDraft,
  onRemove,
}: HouseholdSectionProps) {
  const absences = household.absences
    .filter((absence) => touchesYear(absence, year))
    .toSorted((a, b) => a.start.localeCompare(b.start))
  const absencesInOtherYears = household.absences.length - absences.length

  return (
    <section className="space-y-3 rounded-lg p-4 ring-1 ring-zinc-200 dark:ring-white/10">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[minmax(0,1fr)_12rem_auto]">
        <DraftInput
          aria-label="Name des Haushalts"
          placeholder="z. B. Oma & Opa"
          value={household.name}
          maxLength={60}
          onCommit={(name) => onCommit(updateHousehold(plan, household.id, { name }))}
        />
        <select
          aria-label="Bundesland"
          className={cn(fieldClass, 'max-sm:col-start-1')}
          value={household.federalState ?? ''}
          onChange={(event) =>
            onCommit(
              updateHousehold(plan, household.id, { federalState: event.target.value || null }),
            )
          }
        >
          <option value="">Kein Bundesland</option>
          {FEDERAL_STATES.map((state) => (
            <option key={state.code} value={state.code}>
              {state.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={cn(iconButtonClass, 'max-sm:col-start-2 max-sm:row-start-1')}
          aria-label={`${household.name || 'Haushalt'} löschen`}
          title="Haushalt löschen"
          onClick={onRemove}
        >
          <TrashIcon className="size-4" />
        </button>
      </div>

      <div className="space-y-2">
        <h4 className="text-sm font-semibold">Nicht zu Hause</h4>
        {absences.length === 0 && (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            In {year} keine Abwesenheit eingetragen.
          </p>
        )}
        {absences.map((absence) => (
          <AbsenceRow
            key={absence.id}
            absence={absence}
            onChange={(patch) => onCommit(updateAbsence(plan, absence.id, patch))}
            onRemove={() => onCommit(removeAbsence(plan, absence.id))}
          />
        ))}
        {absencesInOtherYears > 0 && (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            + {absencesInOtherYears} {absencesInOtherYears === 1 ? 'Eintrag' : 'Einträge'} in
            anderen Jahren
          </p>
        )}
        <AddAbsenceForm
          year={year}
          draft={draft}
          onDraft={onDraft}
          onAdd={() => {
            onCommit(withAbsence(plan, household.id, draft))
            onDraft(EMPTY_ABSENCE)
          }}
        />
      </div>
    </section>
  )
}

type AbsenceRowProps = {
  absence: Absence
  onChange: (patch: Partial<Absence>) => void
  onRemove: () => void
}

function AbsenceRow({ absence, onChange, onRemove }: AbsenceRowProps) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[minmax(0,1fr)_16rem_auto]">
      <DraftInput
        aria-label="Ort"
        placeholder="Ort, z. B. Mallorca"
        value={absence.place}
        maxLength={60}
        onCommit={(place) => onChange({ place })}
      />
      <DateRangeField
        aria-label={`Zeitraum ${absence.place || 'der Abwesenheit'}`}
        className="max-sm:col-start-1"
        start={absence.start}
        end={absence.end}
        onChange={(range) => onChange(range)}
      />
      <button
        type="button"
        className={cn(iconButtonClass, 'max-sm:col-start-2 max-sm:row-start-1')}
        aria-label={
          absence.place ? `Abwesenheit in ${absence.place} löschen` : 'Abwesenheit löschen'
        }
        title="Löschen"
        onClick={onRemove}
      >
        <TrashIcon className="size-4" />
      </button>
    </div>
  )
}

type AddAbsenceFormProps = {
  year: number
  draft: AbsenceDraft
  onDraft: (draft: AbsenceDraft) => void
  onAdd: () => void
}

function AddAbsenceForm({ year, draft, onDraft, onAdd }: AddAbsenceFormProps) {
  const { place, start, end } = draft
  const isValid = absenceRange(draft) !== null

  return (
    <form
      className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-lg bg-zinc-50 p-3 ring-1 ring-zinc-200 sm:grid-cols-[minmax(0,1fr)_16rem_auto] dark:bg-white/5 dark:ring-white/10"
      onSubmit={(event) => {
        event.preventDefault()
        if (isValid) onAdd()
      }}
    >
      <input
        type="text"
        aria-label="Ort der Abwesenheit"
        placeholder="Ort, z. B. Mallorca"
        maxLength={60}
        className={fieldClass}
        value={place}
        onChange={(event) => onDraft({ ...draft, place: event.target.value })}
      />
      <DateRangeField
        aria-label="Zeitraum der Abwesenheit (für einen Tag zweimal denselben Tag wählen)"
        className="max-sm:col-start-1"
        start={start}
        end={end}
        minValue={`${year - 1}-01-01`}
        maxValue={`${year + 1}-12-31`}
        initialDay={yearOf(today()) === year ? undefined : `${year}-01-01`}
        onChange={(range) => onDraft({ ...draft, ...range })}
      />
      <button
        type="submit"
        disabled={!isValid}
        aria-label="Abwesenheit hinzufügen"
        className="inline-flex size-9 items-center justify-center rounded-md bg-zinc-900 text-white hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 disabled:opacity-40 max-sm:col-start-2 max-sm:row-start-1 dark:bg-zinc-600 dark:hover:bg-zinc-500"
      >
        <PlusIcon className="size-4" />
      </button>
    </form>
  )
}

type AddHouseholdFormProps = {
  draft: HouseholdDraft
  onDraft: (draft: HouseholdDraft) => void
  onAdd: (household: { name: string; federalState: string | null }) => void
}

function AddHouseholdForm({ draft, onDraft, onAdd }: AddHouseholdFormProps) {
  const { name, federalState } = draft
  const trimmed = name.trim()

  return (
    <form
      className="grid gap-2 rounded-lg bg-zinc-50 p-3 ring-1 ring-zinc-200 sm:grid-cols-[minmax(0,1fr)_12rem_auto] dark:bg-white/5 dark:ring-white/10"
      onSubmit={(event) => {
        event.preventDefault()
        if (!trimmed) return
        onAdd({ name: trimmed, federalState: federalState || null })
      }}
    >
      <input
        type="text"
        aria-label="Name des neuen Haushalts"
        placeholder="z. B. Oma & Opa"
        maxLength={60}
        className={fieldClass}
        value={name}
        onChange={(event) => onDraft({ ...draft, name: event.target.value })}
      />
      <select
        aria-label="Bundesland des neuen Haushalts"
        className={fieldClass}
        value={federalState}
        onChange={(event) => onDraft({ ...draft, federalState: event.target.value })}
      >
        <option value="">Kein Bundesland</option>
        {FEDERAL_STATES.map((state) => (
          <option key={state.code} value={state.code}>
            {state.name}
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={!trimmed}
        className="inline-flex items-center justify-center gap-1 rounded-md bg-zinc-900 px-3 py-2 text-sm font-semibold text-white hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 disabled:opacity-40 dark:bg-zinc-600 dark:hover:bg-zinc-500"
      >
        <PlusIcon className="size-4" />
        Haushalt hinzufügen
      </button>
    </form>
  )
}
