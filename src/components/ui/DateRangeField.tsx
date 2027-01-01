import { lazy, Suspense } from 'react'
import { cn } from '@/lib/cn'
import type { DateRangeFieldProps } from './DateRangePicker'

// React Aria is about 60 kB (gzip); only screens with a date field load it.
const DateRangePickerField = lazy(() => import('./DateRangePicker'))

/**
 * Start and end in one field with one calendar: click the first and the last day. Typing works
 * too; the calendar opens at the start day, so the end is one click away.
 */
export function DateRangeField(props: DateRangeFieldProps) {
  return (
    <Suspense
      fallback={
        <div className={cn('min-w-0', props.className)}>
          {props.label && (
            <span className={cn('block', props.labelClassName ?? 'text-sm font-medium')}>
              {props.label}
            </span>
          )}
          <div
            className={cn(
              'h-9 rounded-md border border-zinc-300 dark:border-white/15 bg-white dark:bg-white/5 shadow-xs',
              props.label && 'mt-1',
            )}
          />
        </div>
      }
    >
      <DateRangePickerField {...props} />
    </Suspense>
  )
}
