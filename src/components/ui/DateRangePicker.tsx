import { CalendarDaysIcon, ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/20/solid'
import { type CalendarDate, parseDate } from '@internationalized/date'
import {
  Button,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  DateInput,
  DateRangePicker,
  DateSegment,
  Dialog,
  Group,
  Heading,
  I18nProvider,
  Label,
  Popover,
  RangeCalendar,
} from 'react-aria-components'
import { cn } from '@/lib/cn'
import { isIsoDay, type IsoDay, today } from '@/lib/dates'

/** Only German: the build drops the other React Aria locales (see `vite.config.ts`). */
const LOCALE = 'de-DE'

export type DateRangeFieldProps = {
  /** Visible label above the field; without it pass `aria-label`. */
  label?: string
  labelClassName?: string
  'aria-label'?: string
  /** `''` or a broken day counts as not set yet. */
  start: string
  end: string
  /** Called once both days are set and in order; a single day is the same day twice. */
  onChange: (range: { start: IsoDay; end: IsoDay }) => void
  minValue?: IsoDay
  maxValue?: IsoDay
  /** Where an empty field starts (typing and calendar); defaults to today. */
  initialDay?: IsoDay
  isDisabled?: boolean
  className?: string
}

function clamp(day: IsoDay, min: IsoDay | undefined, max: IsoDay | undefined) {
  if (min && day < min) return min
  if (max && day > max) return max
  return day
}

function toDate(day: string | undefined): CalendarDate | undefined {
  return day && isIsoDay(day) ? parseDate(day) : undefined
}

/** React Aria's date range picker in our look; load it through `DateRangeField`. */
export default function DateRangePickerField({
  label,
  labelClassName = 'text-sm font-medium',
  'aria-label': ariaLabel,
  start,
  end,
  onChange,
  minValue,
  maxValue,
  initialDay,
  isDisabled,
  className,
}: DateRangeFieldProps) {
  const startDate = toDate(start)
  const endDate = toDate(end)
  const value =
    startDate && endDate && startDate.compare(endDate) <= 0
      ? { start: startDate, end: endDate }
      : null

  return (
    <I18nProvider locale={LOCALE}>
      <DateRangePicker
        aria-label={ariaLabel}
        value={value}
        // Typing or opening the calendar starts from the start day, so the end is close by.
        placeholderValue={startDate ?? toDate(clamp(initialDay ?? today(), minValue, maxValue))}
        minValue={toDate(minValue)}
        maxValue={toDate(maxValue)}
        isDisabled={isDisabled}
        shouldForceLeadingZeros
        onChange={(range) => {
          if (range) onChange({ start: range.start.toString(), end: range.end.toString() })
        }}
        className={cn('group block min-w-0', className)}
      >
        {label && <Label className={cn('block', labelClassName)}>{label}</Label>}
        <Group
          className={cn(
            'flex h-9 w-full min-w-0 items-center rounded-md border border-zinc-300 dark:border-white/15 bg-white dark:bg-white/5 pl-2.5 text-sm shadow-xs',
            'data-focus-within:border-sky-600 dark:data-focus-within:border-sky-500 data-focus-within:ring-1 data-focus-within:ring-sky-600',
            'data-disabled:bg-zinc-50 dark:data-disabled:bg-white/2.5 data-disabled:text-zinc-400 dark:data-disabled:text-zinc-500',
            'data-invalid:border-red-500 dark:data-invalid:border-red-500',
            label && 'mt-1',
          )}
        >
          <div className="flex min-w-0 flex-1 items-center overflow-x-auto whitespace-nowrap">
            <DateInput slot="start" className="flex">
              {(segment) => <Segment segment={segment} />}
            </DateInput>
            <span aria-hidden="true" className="px-1.5 text-zinc-400 dark:text-zinc-500">
              –
            </span>
            <DateInput slot="end" className="flex">
              {(segment) => <Segment segment={segment} />}
            </DateInput>
          </div>
          <Button className="flex h-full shrink-0 items-center rounded-r-md px-2 text-zinc-500 outline-none hover:bg-zinc-50 hover:text-zinc-900 data-focus-visible:outline-2 data-focus-visible:outline-sky-600 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-white">
            <CalendarDaysIcon className="size-4" />
          </Button>
        </Group>
        <Popover
          placement="bottom end"
          className="z-50 rounded-lg bg-white p-3 shadow-lg ring-1 ring-zinc-200 outline-none dark:bg-zinc-800 dark:ring-white/10"
        >
          <Dialog className="outline-none">
            <RangeCalendar className="w-64">
              <header className="mb-2 flex items-center justify-between gap-2">
                <Button slot="previous" className={navButtonClass}>
                  <ChevronLeftIcon className="size-5" />
                </Button>
                <Heading className="text-sm font-semibold" />
                <Button slot="next" className={navButtonClass}>
                  <ChevronRightIcon className="size-5" />
                </Button>
              </header>
              <CalendarGrid className="w-full border-collapse">
                <CalendarGridHeader>
                  {(day) => (
                    <CalendarHeaderCell className="pb-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      {day}
                    </CalendarHeaderCell>
                  )}
                </CalendarGridHeader>
                <CalendarGridBody>
                  {(date) => (
                    <CalendarCell
                      date={date}
                      className={cn(
                        'flex h-8 items-center justify-center text-sm tabular-nums outline-none',
                        'data-outside-month:invisible',
                        'data-disabled:text-zinc-300 dark:data-disabled:text-zinc-600',
                        'data-selected:bg-sky-100 dark:data-selected:bg-sky-400/20 data-selected:text-sky-950 dark:data-selected:text-sky-200',
                        'data-selection-start:rounded-l-md data-selection-start:bg-sky-700 dark:data-selection-start:bg-sky-700 data-selection-start:text-white dark:data-selection-start:text-white',
                        'data-selection-end:rounded-r-md data-selection-end:bg-sky-700 dark:data-selection-end:bg-sky-700 data-selection-end:text-white dark:data-selection-end:text-white',
                        'cursor-default rounded-none hover:bg-zinc-100 dark:hover:bg-white/10 data-selected:hover:bg-sky-200 dark:data-selected:hover:bg-sky-400/30',
                        'data-focus-visible:outline-2 data-focus-visible:-outline-offset-2 data-focus-visible:outline-sky-600',
                      )}
                    />
                  )}
                </CalendarGridBody>
              </CalendarGrid>
            </RangeCalendar>
          </Dialog>
        </Popover>
      </DateRangePicker>
    </I18nProvider>
  )
}

const navButtonClass =
  'flex size-8 items-center justify-center rounded-md text-zinc-600 dark:text-zinc-400 outline-none hover:bg-zinc-100 dark:hover:bg-white/10 data-disabled:opacity-30 data-focus-visible:outline-2 data-focus-visible:outline-sky-600'

function Segment({ segment }: { segment: Parameters<typeof DateSegment>[0]['segment'] }) {
  return (
    <DateSegment
      segment={segment}
      className={cn(
        'rounded-sm px-px tabular-nums outline-none',
        'data-placeholder:text-zinc-400 dark:data-placeholder:text-zinc-500 data-[type=literal]:px-0',
        'data-focused:bg-sky-700 data-focused:text-white dark:data-focused:text-white',
      )}
    />
  )
}
