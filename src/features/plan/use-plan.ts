import { getRouteApi, useRouter } from '@tanstack/react-router'
import { today, yearOf } from '@/lib/dates'
import { usePlanContext } from './plan-context'

const routeApi = getRouteApi('/')

/**
 * The shared plan (see `PlanProvider`). `commit` updates the screen at once and saves a moment
 * later. `readOnly` is true for the view role: every place that changes the plan checks this one
 * flag.
 */
export function usePlan() {
  const { server: _server, ...plan } = usePlanContext()
  return plan
}

/** Loading, conflicts, sign out. */
export function useServerControls() {
  return usePlanContext().server
}

/**
 * Year, detail range and the other households, all kept in the link.
 *
 * Scroll positions: the router restores them on back and forward. Opening a detail view counts
 * its steps away from the overview in the history state (`detailDepth`), so "Jahresübersicht"
 * goes back in history to the overview entry and lands where the user left it. Changes that
 * replace the entry (wider range, toggles) keep the scroll position.
 */
export function useView() {
  const search = routeApi.useSearch()
  const navigate = routeApi.useNavigate()
  const router = useRouter()
  const year = search.year ?? yearOf(today())
  const range =
    search.from && search.to && search.from <= search.to
      ? { start: search.from, end: search.to }
      : null

  function setYear(nextYear: number) {
    void navigate({
      search: (previous) => ({ ...previous, year: nextYear, from: undefined, to: undefined }),
    })
  }

  function openRange(start: string, end: string, history: 'push' | 'replace' = 'push') {
    const depth = router.state.location.state.detailDepth
    const nextDepth = range === null ? 1 : depth === undefined ? undefined : depth + 1
    void navigate({
      search: (previous) => ({ ...previous, year, from: start, to: end }),
      replace: history === 'replace',
      resetScroll: history === 'push',
      state: (previous) => ({
        ...previous,
        detailDepth: history === 'replace' ? previous.detailDepth : nextDepth,
      }),
    })
  }

  function closeRange() {
    const depth = router.state.location.state.detailDepth
    if (depth !== undefined && depth > 0) {
      router.history.go(-depth)
      return
    }
    // Opened from a link: there is no overview entry to go back to.
    void navigate({ search: (previous) => ({ ...previous, from: undefined, to: undefined }) })
  }

  const showOthers = search.others !== 'hide'

  function setShowOthers(show: boolean) {
    void navigate({
      search: (previous) => ({ ...previous, others: show ? undefined : ('hide' as const) }),
      replace: true,
      resetScroll: false,
    })
  }

  return { year, range, setYear, openRange, closeRange, showOthers, setShowOthers }
}
