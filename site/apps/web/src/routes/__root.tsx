import {
  ClientOnly,
  HeadContent,
  Scripts,
  Outlet,
  Link,
  useRouter,
  createRootRouteWithContext,
  type ErrorComponentProps,
} from "@tanstack/react-router"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useEffect } from "react"
import { Button } from "@workspace/ui/components/sigil-button"
import { HomeIcon, AlertTriangleIcon, SearchXIcon } from "lucide-react"

import {
  ThemeProvider,
  initTheme,
  getSSRThemeClass,
  useThemeShortcut,
  useModeShortcut,
  NO_FLASH_SCRIPT,
} from "@workspace/ui/lib/theme"
import { initCodeLang } from "@/lib/code-lang"
import { SiteNav } from "@/components/site-nav"

import "@workspace/ui/globals.css"
import "@workspace/ui/chart-themed.css"
import "@workspace/ui/fonts.css"
import "@workspace/ui/themes.css"

const SPA_SHELL = import.meta.env.VITE_SPA_SHELL === "1"

interface RouterContext {
  queryClient: QueryClient
}

export const Route = createRootRouteWithContext<RouterContext>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "acausal — seeded generation, conditioning, and graph networks" },
      {
        name: "description",
        content:
          "Dependency-free Rust core for seeded RNG, weighted choices, Markov models, exact finite conditioning, counter hashing, and pairwise graph networks.",
      },
      {
        property: "og:title",
        content: "acausal — seeded generation, conditioning, and graph networks",
      },
      {
        property: "og:description",
        content:
          "Models hold reusable data; callers supply random state explicitly. Identical results in Rust, JavaScript/WebAssembly, and Python.",
      },
      { property: "og:url", content: "https://acausal.nightwork.dev" },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "manifest", href: "/manifest.json" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&family=JetBrains+Mono:ital,wght@0,100..800;1,100..800&family=Archivo:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Archivo+Black&family=Barlow+Condensed:wght@400;500;600&family=Chakra+Petch:wght@500;600;700&family=Courier+Prime:ital,wght@0,400;0,700;1,400&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,300..600&family=Spectral:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400&display=optional",
      },
    ],
  }),
  component: RootComponent,
  notFoundComponent: NotFound,
  errorComponent: ErrorBoundary,
  shellComponent: RootDocument,
})

function RootComponent() {
  const { queryClient } = Route.useRouteContext()

  useEffect(() => {
    initTheme()
    initCodeLang()
  }, [])

  useThemeShortcut()
  useModeShortcut()

  const shell = (
    <div className="flex h-svh flex-col">
      <SiteNav />
      <main className="min-h-0 flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  )

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>{SPA_SHELL ? <ClientOnly>{shell}</ClientOnly> : shell}</ThemeProvider>
    </QueryClientProvider>
  )
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={getSSRThemeClass()} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: NO_FLASH_SCRIPT }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}

function NotFound() {
  return (
    <div className="flex min-h-[50vh] flex-1 items-center justify-center p-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <SearchXIcon className="size-8 text-muted-foreground" />
        <h1 className="font-mono text-lg font-medium">Page not found</h1>
        <p className="text-sm text-muted-foreground">That route does not exist.</p>
        <Button variant="outline" size="sm" nativeButton={false} render={<Link to="/" />}>
          <HomeIcon className="size-3.5" />
          Back home
        </Button>
      </div>
    </div>
  )
}

function ErrorBoundary({ error }: ErrorComponentProps) {
  const router = useRouter()
  return (
    <div className="flex min-h-[50vh] flex-1 items-center justify-center p-6">
      <div className="flex max-w-md flex-col items-center gap-3 text-center">
        <AlertTriangleIcon className="size-8 text-destructive" />
        <h1 className="font-mono text-lg font-medium">Something went wrong</h1>
        <p className="font-mono text-xs text-muted-foreground">
          {error instanceof Error ? error.message : String(error)}
        </p>
        <Button variant="outline" size="sm" onClick={() => router.invalidate()}>
          Retry
        </Button>
      </div>
    </div>
  )
}
