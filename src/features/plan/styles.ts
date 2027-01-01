import type { Carer, StayKind } from './plan-schema'

/** Shared colours so calendar, chart, lists and legend always agree. */
export const STAY_STYLES: Record<StayKind, { bar: string; soft: string; label: string }> = {
  away: {
    bar: 'bg-sky-600',
    soft: 'bg-sky-100 dark:bg-sky-400/20 text-sky-900 dark:text-sky-200',
    label: 'Unterwegs',
  },
  home: {
    bar: 'bg-emerald-600',
    soft: 'bg-emerald-100 dark:bg-emerald-400/15 text-emerald-900 dark:text-emerald-200',
    label: 'Zuhause',
  },
}

export const CARER_STYLES: Record<Carer, { bar: string; soft: string; dot: string }> = {
  mother: {
    bar: 'bg-fuchsia-600',
    soft: 'bg-fuchsia-100 dark:bg-fuchsia-400/15 text-fuchsia-900 dark:text-fuchsia-200',
    dot: 'bg-fuchsia-600',
  },
  father: {
    bar: 'bg-indigo-600',
    soft: 'bg-indigo-100 dark:bg-indigo-400/15 text-indigo-900 dark:text-indigo-200',
    dot: 'bg-indigo-600',
  },
  grandparents: {
    bar: 'bg-lime-700',
    soft: 'bg-lime-100 dark:bg-lime-400/15 text-lime-900 dark:text-lime-200',
    dot: 'bg-lime-700',
  },
  external: {
    bar: 'bg-orange-600',
    soft: 'bg-orange-100 dark:bg-orange-400/15 text-orange-900 dark:text-orange-200',
    dot: 'bg-orange-600',
  },
}

export function stayTitle(stay: { kind: StayKind; place: string }) {
  return stay.place.trim() || STAY_STYLES[stay.kind].label
}
