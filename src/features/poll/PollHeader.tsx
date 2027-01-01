import { Link, useRouter } from '@tanstack/react-router'
import { linkClass } from '@/components/ui/classes'
import { Wordmark } from '@/components/Wordmark'

/** Brand and the way back to the planner, for every poll page. */
export function PollHeader() {
  const router = useRouter()
  return (
    <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
      <p className="text-sm font-semibold tracking-tight text-zinc-700 dark:text-zinc-300">
        <Wordmark claim="none" />
      </p>
      <Link
        to="/"
        className={`${linkClass} text-sm`}
        onClick={(event) => {
          // Back to the planner entry we came from, so its year, view and scroll position return.
          if (!router.state.location.state.fromPlanner) return
          event.preventDefault()
          router.history.back()
        }}
      >
        Zum Urlaubsplaner
      </Link>
    </header>
  )
}
