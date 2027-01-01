import { DateRangeDisplay } from '@/components/ui/DateDisplay'
import type { Calendar } from '@/features/holidays/periods'
import { type DayRange, touchesYear } from '@/features/plan/plan-actions'
import { cn } from '@/lib/cn'
import { addDays, formatDay, type IsoDay, isoWeekday, yearOf } from '@/lib/dates'
import { paddedRange } from './zoom-range'

type HolidayListProps = {
  year: number
  calendar: Calendar
  gaps: Set<IsoDay>
  today: IsoDay
  onOpen: (range: DayRange) => void
  onEdit: (() => void) | undefined
}

const PAST_ROW_CLASS =
  'opacity-50 transition duration-150 hover:opacity-100 focus-within:opacity-100 motion-reduce:transition-none print:opacity-100'

const EDIT_BUTTON_CLASS =
  'rounded-md px-2 py-1 text-xs font-medium text-sky-700 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-400/10 focus-visible:outline-2 focus-visible:outline-sky-600 print:hidden'

function gapsWithin(range: DayRange, gaps: Set<IsoDay>) {
  let count = 0
  for (const day of gaps) {
    if (day >= range.start && day <= range.end) count += 1
  }
  return count
}

/** School holidays and public holidays of the year, with what is still unplanned. */
export function HolidayList({ year, calendar, gaps, today, onOpen, onEdit }: HolidayListProps) {
  const schoolHolidays = calendar.schoolHolidays.filter((period) => touchesYear(period, year))
  const publicHolidays = calendar.publicHolidays.filter((period) => yearOf(period.start) === year)

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <section className="rounded-lg bg-white p-4 shadow-xs ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-white/10">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold">Ferien und schulfreie Tage {year}</h3>
          {onEdit && (
            <button type="button" className={EDIT_BUTTON_CLASS} onClick={onEdit}>
              Anpassen
            </button>
          )}
        </div>
        <ul className="mt-2 divide-y divide-zinc-100 text-sm dark:divide-white/10">
          {schoolHolidays.map((period) => {
            const open = gapsWithin(period, gaps)
            return (
              <li
                key={`${period.start}-${period.name}`}
                className={period.end < today ? PAST_ROW_CLASS : undefined}
              >
                <button
                  type="button"
                  className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-0.5 rounded-sm py-2 text-left hover:bg-amber-50 focus-visible:outline-2 focus-visible:outline-sky-600 dark:hover:bg-amber-400/10"
                  onClick={() => onOpen(paddedRange(period))}
                >
                  <span className="font-medium">{period.name}</span>
                  <span className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
                    <DateRangeDisplay start={period.start} end={period.end} />
                    {period.end < today ? (
                      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-500 dark:bg-white/10 dark:text-zinc-400">
                        vorbei
                      </span>
                    ) : open > 0 ? (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800 dark:bg-red-400/15 dark:text-red-300">
                        {open} {open === 1 ? 'Tag' : 'Tage'} offen
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300">
                        geplant
                      </span>
                    )}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>
      <section className="rounded-lg bg-white p-4 shadow-xs ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-white/10">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold">Feiertage und Brückentage {year}</h3>
          {onEdit && (
            <button type="button" className={EDIT_BUTTON_CLASS} onClick={onEdit}>
              Anpassen
            </button>
          )}
        </div>
        <ul className="mt-2 divide-y divide-zinc-100 text-sm dark:divide-white/10">
          {publicHolidays.map((period) => {
            const weekday = isoWeekday(period.start)
            // The bridge day next to this holiday, as computed for the calendar.
            const bridgeDay = [addDays(period.start, -1), addDays(period.end, 1)].find(
              (day) => calendar.days.get(day)?.bridgeDay,
            )
            return (
              <li
                key={period.start}
                className={cn(
                  'flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-1.5',
                  period.end < today && PAST_ROW_CLASS,
                )}
              >
                <span className={weekday > 5 ? 'text-zinc-400 dark:text-zinc-500' : undefined}>
                  {period.name}
                </span>
                <span className="ml-auto text-right whitespace-nowrap text-zinc-600 tabular-nums dark:text-zinc-400">
                  {formatDay(period.start, 'EEEEEE dd.MM.')}
                  {bridgeDay && (
                    <span className="ml-2 rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-900 dark:bg-orange-400/15 dark:text-orange-200">
                      Brückentag {formatDay(bridgeDay, 'EEEEEE dd.MM.')}
                    </span>
                  )}
                </span>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
