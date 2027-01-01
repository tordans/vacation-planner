import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react'
import { ArrowUturnLeftIcon, PlusIcon, TrashIcon } from '@heroicons/react/20/solid'
import { useState } from 'react'
import { DateRangeField } from '@/components/ui/DateRangeField'
import { DraftInput } from '@/components/ui/DraftInput'
import { PortalHost } from '@/components/ui/PortalHost'
import { applyCalendarEdits, type Period, type YearPeriods } from '@/features/holidays/periods'
import {
  addCustomDay,
  adjustHoliday,
  removeCustomDay,
  touchesYear,
  updateCustomDay,
} from '@/features/plan/plan-actions'
import type { Plan } from '@/features/plan/plan-schema'
import { cn } from '@/lib/cn'
import { formatDayShort, isIsoDay, today, yearOf } from '@/lib/dates'
import { IcsImport } from './IcsImport'

type CalendarDialogProps = {
  open: boolean
  onClose: () => void
  plan: Plan
  year: number
  /** Holidays as imported, before the family's corrections. */
  source: YearPeriods
  federalStateName: string
  onCommit: (plan: Plan) => void
}

const dateClass =
  'block w-full rounded-md border-zinc-300 dark:border-white/15 text-sm shadow-xs focus:border-sky-600 dark:bg-white/5 dark:focus:border-sky-500 focus:ring-sky-600 disabled:bg-zinc-50 dark:disabled:bg-white/2.5 disabled:text-zinc-400 dark:disabled:text-zinc-500'
const iconButtonClass =
  'inline-flex size-9 shrink-0 items-center justify-center rounded-md text-zinc-500 dark:text-zinc-400 ring-1 ring-zinc-300 dark:ring-white/15 ring-inset hover:bg-zinc-50 dark:hover:bg-white/5 hover:text-zinc-900 dark:hover:text-white focus-visible:outline-2 focus-visible:outline-sky-600'

type CustomDayDraft = { name: string; start: string; end: string }

const EMPTY_CUSTOM_DAY: CustomDayDraft = { name: '', start: '', end: '' }

/** A filled-in "new day" row as a period, or null while it has no valid dates. */
function customDayFrom(draft: CustomDayDraft): Period | null {
  const end = draft.end || draft.start
  if (!isIsoDay(draft.start) || !isIsoDay(end) || draft.start > end) return null
  return { name: draft.name.trim() || 'Schulfrei', start: draft.start, end }
}

/** All school-free days of the year: the imported ones can be corrected, own ones added. */
export function CalendarDialog({
  open,
  onClose,
  plan,
  year,
  source,
  federalStateName,
  onCommit,
}: CalendarDialogProps) {
  const customDays = plan.customDays
    .map((day, index) => ({ day, index }))
    .filter(({ day }) => touchesYear(day, year))
    .toSorted((a, b) => a.day.start.localeCompare(b.day.start))
  // The "new day" row lives here, so closing the dialog saves it like the existing rows.
  const [draft, setDraft] = useState<CustomDayDraft>(EMPTY_CUSTOM_DAY)

  function close() {
    const day = customDayFrom(draft)
    if (day) onCommit(addCustomDay(plan, day))
    setDraft(EMPTY_CUSTOM_DAY)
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
                <DialogTitle className="text-lg font-semibold">
                  Ferien und Feiertage {year} anpassen
                </DialogTitle>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                  Ferien und Feiertage für {federalStateName} kommen von mehr-schulferien.de. Du
                  kannst sie hier korrigieren oder entfernen und eigene schulfreie Tage ergänzen.
                  Alle Änderungen werden wie der Plan gemeinsam gespeichert.
                </p>
              </div>

              <section className="space-y-2">
                <h3 className="text-sm font-semibold">Eigene schulfreie Tage</h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  Zum Beispiel Studientag, Hort oder Kita geschlossen. Sie zählen wie Ferien: Das
                  Kind ist zu Hause und der Tag braucht eine Betreuung. Termine aus einer iCal-Datei
                  (etwa vom Schulkalender) kannst du laden und auswählen.
                </p>
                {customDays.map(({ day, index }) => (
                  <PeriodRow
                    key={index}
                    period={day}
                    onChange={(next) => onCommit(updateCustomDay(plan, index, next))}
                    action={
                      <button
                        type="button"
                        className={iconButtonClass}
                        aria-label={`${day.name || 'Eintrag'} löschen`}
                        onClick={() => onCommit(removeCustomDay(plan, index))}
                      >
                        <TrashIcon className="size-4" />
                      </button>
                    }
                  />
                ))}
                <IcsImport
                  year={year}
                  calendar={applyCalendarEdits(source, plan)}
                  customDays={plan.customDays}
                  onImport={(days) => onCommit(days.reduce(addCustomDay, plan))}
                />
                <AddCustomDay
                  year={year}
                  draft={draft}
                  onDraft={setDraft}
                  onAdd={(day) => {
                    onCommit(addCustomDay(plan, day))
                    setDraft(EMPTY_CUSTOM_DAY)
                  }}
                />
              </section>

              <ImportedSection
                title="Ferien"
                kind="school"
                periods={source.schoolHolidays.filter((period) => touchesYear(period, year))}
                plan={plan}
                onCommit={onCommit}
              />
              <ImportedSection
                title="Feiertage"
                kind="public"
                periods={source.publicHolidays.filter((period) => touchesYear(period, year))}
                plan={plan}
                onCommit={onCommit}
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

type ImportedSectionProps = {
  title: string
  kind: 'school' | 'public'
  periods: Period[]
  plan: Plan
  onCommit: (plan: Plan) => void
}

function ImportedSection({ title, kind, periods, plan, onCommit }: ImportedSectionProps) {
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold">{title}</h3>
      {periods.length === 0 && (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">Noch nichts geladen.</p>
      )}
      {periods.map((original) => {
        const adjustment = plan.adjustments.find(
          (candidate) =>
            candidate.kind === kind &&
            candidate.start === original.start &&
            candidate.end === original.end,
        )
        const isRemoved = adjustment?.replacement === null
        const shown = adjustment?.replacement ?? original
        const key = { kind, start: original.start, end: original.end }
        return (
          <PeriodRow
            key={`${original.start}-${original.end}`}
            period={shown}
            isRemoved={isRemoved}
            hint={
              isRemoved
                ? 'entfernt'
                : adjustment
                  ? `geändert, importiert: ${original.name}, ${formatDayShort(original.start)}${
                      original.start === original.end ? '' : ` bis ${formatDayShort(original.end)}`
                    }`
                  : undefined
            }
            onChange={(next) => {
              const merged = { ...shown, ...next }
              const isOriginal =
                merged.name === original.name &&
                merged.start === original.start &&
                merged.end === original.end
              onCommit(adjustHoliday(plan, key, isOriginal ? undefined : merged))
            }}
            action={
              adjustment ? (
                <button
                  type="button"
                  className={iconButtonClass}
                  aria-label={`${original.name} zurücksetzen`}
                  title="Zurücksetzen"
                  onClick={() => onCommit(adjustHoliday(plan, key, undefined))}
                >
                  <ArrowUturnLeftIcon className="size-4" />
                </button>
              ) : (
                <button
                  type="button"
                  className={iconButtonClass}
                  aria-label={`${original.name} entfernen`}
                  title="Entfernen"
                  onClick={() => onCommit(adjustHoliday(plan, key, null))}
                >
                  <TrashIcon className="size-4" />
                </button>
              )
            }
          />
        )
      })}
    </section>
  )
}

type PeriodRowProps = {
  period: Period
  isRemoved?: boolean
  hint?: string
  onChange: (patch: Partial<Period>) => void
  action: React.ReactNode
}

function PeriodRow({ period, isRemoved = false, hint, onChange, action }: PeriodRowProps) {
  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[minmax(0,1fr)_16rem_auto]">
        <DraftInput
          aria-label="Name"
          value={period.name}
          disabled={isRemoved}
          maxLength={60}
          className={cn(
            'disabled:bg-zinc-50 dark:disabled:bg-white/2.5 disabled:text-zinc-400 dark:disabled:text-zinc-500',
            isRemoved && 'line-through',
          )}
          onCommit={(name) => onChange({ name })}
        />
        <DateRangeField
          aria-label={`Zeitraum ${period.name}`}
          className="max-sm:col-start-1"
          start={period.start}
          end={period.end}
          isDisabled={isRemoved}
          onChange={(range) => onChange(range)}
        />
        <div className="max-sm:col-start-2 max-sm:row-start-1">{action}</div>
      </div>
      {hint && <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">{hint}</p>}
    </div>
  )
}

type AddCustomDayProps = {
  year: number
  draft: CustomDayDraft
  onDraft: (draft: CustomDayDraft) => void
  onAdd: (day: Period) => void
}

function AddCustomDay({ year, draft, onDraft, onAdd }: AddCustomDayProps) {
  const { name, start, end } = draft
  const day = customDayFrom(draft)
  const isValid = day !== null

  return (
    <form
      className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-lg bg-zinc-50 p-3 ring-1 ring-zinc-200 sm:grid-cols-[minmax(0,1fr)_16rem_auto] dark:bg-white/5 dark:ring-white/10"
      onSubmit={(event) => {
        event.preventDefault()
        if (day) onAdd(day)
      }}
    >
      <input
        type="text"
        aria-label="Name des schulfreien Tags"
        placeholder="z. B. Studientag"
        maxLength={60}
        className={dateClass}
        value={name}
        onChange={(event) => onDraft({ ...draft, name: event.target.value })}
      />
      <DateRangeField
        aria-label="Zeitraum des schulfreien Tags (für einen Tag zweimal denselben Tag wählen)"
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
        aria-label="Schulfreien Tag hinzufügen"
        className="inline-flex size-9 items-center justify-center rounded-md bg-zinc-900 text-white hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 disabled:opacity-40 max-sm:col-start-2 max-sm:row-start-1 dark:bg-zinc-600 dark:hover:bg-zinc-500"
      >
        <PlusIcon className="size-4" />
      </button>
    </form>
  )
}
