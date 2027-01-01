import { Fragment } from 'react'
import { Tooltip } from '@/components/ui/tooltip'
import { federalStateByCode } from '@/features/holidays/federal-states'
import type { Calendar, Period } from '@/features/holidays/periods'
import {
  carerLabel,
  type Household,
  PARENT_ROLES,
  parentLabel,
  type Plan,
} from '@/features/plan/plan-schema'
import { CARER_STYLES, STAY_STYLES, stayTitle } from '@/features/plan/styles'
import { cn } from '@/lib/cn'
import {
  addDays,
  formatDayFull,
  type IsoDay,
  isoWeek,
  isoWeekday,
  MONTH_NAMES,
  WEEKDAY_LABELS,
} from '@/lib/dates'
import { paddedRange } from './zoom-range'

type MonthBlockProps = {
  year: number
  /** 0 = January */
  month: number
  plan: Plan
  calendar: Calendar
  /** Other households to mark; empty when they are hidden. */
  households: Household[]
  /** School holidays per federal state code of the households. */
  householdHolidays: Map<string, Period[]>
  gaps: Set<IsoDay>
  today: IsoDay
  onOpenDay: (day: IsoDay) => void
  onOpenMonth: (start: IsoDay, end: IsoDay) => void
}

/** The past is done: faded until the month card is hovered or focused. */
const PAST_CLASS =
  'opacity-40 grayscale transition duration-150 group-hover/month:opacity-100 group-hover/month:grayscale-0 group-focus-within/month:opacity-100 group-focus-within/month:grayscale-0 motion-reduce:transition-none print:opacity-100 print:grayscale-0'

/** One thin line per household at the top edge of a day, from the first household down. */
const HOUSEHOLD_LINE_TOP = ['top-0.5', 'top-1.5', 'top-2.5'] as const

function holidayOn(day: IsoDay, household: Household, householdHolidays: Map<string, Period[]>) {
  if (!household.federalState) return undefined
  return householdHolidays
    .get(household.federalState)
    ?.find((period) => period.start <= day && period.end >= day)
}

function householdsOn(
  day: IsoDay,
  households: Household[],
  householdHolidays: Map<string, Period[]>,
) {
  return households.map((household, index) => ({
    household,
    index,
    holiday: holidayOn(day, household, householdHolidays),
    absence: household.absences.find((absence) => absence.start <= day && absence.end >= day),
  }))
}

function monthDays(year: number, month: number) {
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}-`
  const first = `${prefix}01`
  const days: IsoDay[] = []
  for (let day = first; day.startsWith(prefix); day = addDays(day, 1)) days.push(day)
  return days
}

export function MonthBlock({
  year,
  month,
  plan,
  calendar,
  households,
  householdHolidays,
  gaps,
  today,
  onOpenDay,
  onOpenMonth,
}: MonthBlockProps) {
  const days = monthDays(year, month)
  const first = days[0]!
  const last = days.at(-1)!
  // Holidays touching this month, e.g. "Osterferien" in both March and April.
  const schoolHolidays = calendar.schoolHolidays.filter(
    (period) => period.start <= last && period.end >= first,
  )
  const leadingBlanks = isoWeekday(first) - 1
  const cells: Array<IsoDay | null> = [...Array<null>(leadingBlanks).fill(null), ...days]
  while (cells.length % 7 !== 0) cells.push(null)
  const weeks = Array.from({ length: cells.length / 7 }, (_, index) =>
    cells.slice(index * 7, index * 7 + 7),
  )

  return (
    <section className="group/month break-inside-avoid rounded-lg bg-white p-3 shadow-xs ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-white/10">
      <div
        className={cn('flex flex-wrap items-baseline gap-x-2 gap-y-1', last < today && PAST_CLASS)}
      >
        <h3>
          <button
            type="button"
            className="rounded-sm text-sm font-semibold hover:text-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:hover:text-sky-400"
            onClick={() => onOpenMonth(addDays(first, -3), addDays(last, 3))}
          >
            {MONTH_NAMES[month]}
          </button>
        </h3>
        {schoolHolidays.map((period) => (
          <button
            key={`${period.start}-${period.name}`}
            type="button"
            className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-950 hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600 dark:bg-amber-400/20 dark:text-amber-200 dark:hover:bg-amber-400/30 print:bg-transparent print:px-0"
            onClick={() => {
              const range = paddedRange(period)
              onOpenMonth(range.start, range.end)
            }}
          >
            {period.name}
          </button>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-[1.5rem_repeat(7,minmax(0,1fr))] gap-px text-center text-xs">
        <span className="text-[0.625rem] text-zinc-400 dark:text-zinc-500">KW</span>
        {WEEKDAY_LABELS.map((label) => (
          <span key={label} className="pb-1 font-medium text-zinc-500 dark:text-zinc-400">
            {label}
          </span>
        ))}
        {weeks.map((week) => {
          const weekDay = week.find((day) => day !== null)!
          return [
            <span
              key={`kw-${weekDay}`}
              className="self-center text-[0.625rem] text-zinc-400 tabular-nums dark:text-zinc-500"
            >
              {isoWeek(weekDay)}
            </span>,
            ...week.map((day, index) =>
              day === null ? (
                <span key={`blank-${weekDay}-${index}`} />
              ) : (
                <DayCell
                  key={day}
                  day={day}
                  plan={plan}
                  calendar={calendar}
                  households={households}
                  householdHolidays={householdHolidays}
                  isGap={gaps.has(day)}
                  isToday={day === today}
                  isPast={day < today}
                  onOpen={onOpenDay}
                />
              ),
            ),
          ]
        })}
      </div>
    </section>
  )
}

type DayCellProps = {
  day: IsoDay
  plan: Plan
  calendar: Calendar
  households: Household[]
  householdHolidays: Map<string, Period[]>
  isGap: boolean
  isToday: boolean
  isPast: boolean
  onOpen: (day: IsoDay) => void
}

function DayCell({
  day,
  plan,
  calendar,
  households,
  householdHolidays,
  isGap,
  isToday,
  isPast,
  onOpen,
}: DayCellProps) {
  const info = calendar.days.get(day)
  const isWeekend = isoWeekday(day) > 5
  const covering = plan.entries.filter(
    (candidate) => candidate.start <= day && candidate.end >= day,
  )
  const entry = covering.find((candidate) => !candidate.isIdea)
  const ideas = covering.filter((candidate) => candidate.isIdea && !candidate.isDiscarded)
  const leaves = plan.personalLeave.filter(
    (candidate) => candidate.start <= day && candidate.end >= day,
  )
  const onLeave = PARENT_ROLES.filter((role) => leaves.some((leave) => leave.parent === role))
  const others = householdsOn(day, households, householdHolidays)

  return (
    <Tooltip
      className="flex"
      content={
        <>
          <span className="block">{formatDayFull(day)}</span>
          {info?.publicHoliday && (
            <span className="block text-rose-200">Feiertag: {info.publicHoliday}</span>
          )}
          {info?.bridgeDay && <span className="block text-orange-200">Brückentag</span>}
          {info?.schoolHoliday && (
            <span className="block text-amber-200">{info.schoolHoliday}</span>
          )}
          {entry && (
            <span className="block text-sky-200">
              {stayTitle(entry)} ·{' '}
              {entry.carers.length > 0
                ? entry.carers.map((carer) => carerLabel(plan, carer)).join(', ')
                : 'Betreuung offen'}
            </span>
          )}
          {ideas.map((idea) => (
            <span key={idea.id} className="block text-sky-100">
              Idee: {stayTitle(idea)}
            </span>
          ))}
          {leaves.map((leave) => (
            <span key={leave.id} className="block text-fuchsia-200">
              {parentLabel(plan, leave.parent)}: {stayTitle(leave)} (eigener Urlaub)
            </span>
          ))}
          {others.map(({ household, holiday, absence }) => (
            <Fragment key={household.id}>
              {holiday && household.federalState && (
                <span className="block text-zinc-300">
                  {household.name}: {holiday.name} (
                  {federalStateByCode(household.federalState).name})
                </span>
              )}
              {absence && (
                <span className="block text-zinc-300">
                  {household.name}: nicht zu Hause
                  {absence.place && ` (${absence.place})`}
                </span>
              )}
            </Fragment>
          ))}
          {isGap && <span className="block text-red-300">Noch nicht geplant</span>}
        </>
      }
    >
      <button
        type="button"
        aria-label={formatDayFull(day)}
        className={cn(
          'relative flex h-9 w-full items-center justify-center rounded-sm tabular-nums outline-none hover:ring-2 hover:ring-sky-600 hover:ring-inset focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-inset',
          isWeekend
            ? 'bg-zinc-100 dark:bg-white/5 text-zinc-400 dark:text-zinc-500'
            : 'bg-white dark:bg-zinc-900',
          info?.schoolHoliday &&
            'bg-amber-100 dark:bg-amber-400/20 text-amber-950 dark:text-amber-200',
          info?.schoolHoliday && isWeekend && 'text-amber-900/50 dark:text-amber-200/50',
          info?.publicHoliday &&
            'bg-rose-200 dark:bg-rose-400/35 font-semibold text-rose-950 dark:text-rose-100',
          info?.bridgeDay && 'outline-2 -outline-offset-2 outline-orange-500 outline-dashed',
          isToday && 'font-bold underline decoration-2 underline-offset-2',
          isPast && PAST_CLASS,
        )}
        onClick={() => onOpen(day)}
      >
        {Number(day.slice(8, 10))}
        {onLeave.length > 0 && (
          <span className="absolute top-0.5 left-0.5 flex gap-px">
            {onLeave.map((role) => (
              <span key={role} className={cn('size-1.5 rounded-full', CARER_STYLES[role].dot)} />
            ))}
          </span>
        )}
        {others
          .slice(0, HOUSEHOLD_LINE_TOP.length)
          .map(({ household, index, holiday, absence }) =>
            absence || holiday ? (
              <span
                key={household.id}
                aria-hidden
                className={cn(
                  'absolute inset-x-3 rounded-full',
                  HOUSEHOLD_LINE_TOP[index],
                  absence
                    ? 'h-1 bg-zinc-700 dark:bg-zinc-300'
                    : 'h-0.5 bg-zinc-400 dark:bg-zinc-500',
                )}
              />
            ) : null,
          )}
        {isGap && <span className="absolute top-0.5 right-0.5 size-1.5 rounded-full bg-red-500" />}
        {!entry && ideas[0] && (
          <span
            aria-hidden
            className={cn(
              'absolute inset-x-1 bottom-0.5 border-b-2 border-dashed',
              ideas[0].kind === 'away'
                ? 'border-sky-600 dark:border-sky-500'
                : 'border-emerald-600 dark:border-emerald-500',
            )}
          />
        )}
        {entry && (
          <span
            className={cn(
              'absolute inset-x-0 bottom-0 h-1.5',
              STAY_STYLES[entry.kind].bar,
              entry.carers.length === 0 && 'opacity-40',
              entry.start === day && 'rounded-l-full',
              entry.end === day && 'rounded-r-full',
            )}
          />
        )}
      </button>
    </Tooltip>
  )
}
