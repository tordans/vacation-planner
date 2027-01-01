import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  redirect,
} from '@tanstack/react-router'
import App from '@/App'
import { PollPage } from '@/features/poll/PollPage'
import { PollStartPage } from '@/features/poll/PollStartPage'
import { routerSearch } from '@/lib/router-search'
import { appSearchSchema } from '@/lib/search'

const rootRoute = createRootRoute({
  beforeLoad: ({ location }) => {
    const { pathname, searchStr, hash } = location
    if (pathname.length <= 1 || !pathname.endsWith('/')) return
    const stripped = pathname.replace(/\/+$/, '') || '/'
    throw redirect({
      href: `${stripped}${searchStr}${hash ? `#${hash}` : ''}`,
      replace: true,
    })
  },
  errorComponent: function RootError() {
    return (
      <main className="mx-auto grid min-h-svh max-w-[40rem] place-content-center gap-2 p-6">
        <h1 className="text-xl font-semibold">Da ist etwas schiefgelaufen</h1>
        <p className="text-zinc-600 dark:text-zinc-400">Bitte die Seite neu laden.</p>
      </main>
    )
  },
  component: Outlet,
})

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  validateSearch: appSearchSchema,
  component: App,
})

// The poll lives in its link and needs no key, so these routes sit outside the key gate of `App`.
const pollStartRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/abstimmung',
  component: PollStartPage,
})

const pollRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/abstimmung/$name',
  component: PollPage,
})

const routeTree = rootRoute.addChildren([indexRoute, pollStartRoute, pollRoute])

export const router = createRouter({
  routeTree,
  basepath: import.meta.env.BASE_URL,
  trailingSlash: 'never',
  // Back and forward return to where the page was; see `useView` for the detail view.
  scrollRestoration: true,
  parseSearch: routerSearch.parse,
  stringifySearch: routerSearch.stringify,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
  interface HistoryState {
    /** History steps since the year overview; set while a detail view is open. */
    detailDepth?: number
    /** The poll was started from the planner, so "Zum Urlaubsplaner" can go back to it. */
    fromPlanner?: boolean
  }
}
