import { Link, useLocation } from "@tanstack/react-router"
import { cn } from "@workspace/ui/lib/utils"
import { ThemePicker } from "@workspace/ui/components/theme-picker"

const SECTIONS = [
  { to: "/start", label: "start", segment: "/start" },
  { to: "/concepts", label: "concepts", segment: "/concepts" },
  { to: "/guide", label: "guide", segment: "/guide" },
  { to: "/playground", label: "playground", segment: "/playground" },
] as const

const linkBase = "rounded-md px-2.5 py-1 transition-colors hover:text-foreground"

export function SiteNav() {
  const { pathname } = useLocation()

  return (
    <header className="flex h-12 shrink-0 items-center gap-1 border-b border-border bg-background px-6 font-mono text-sm">
      <Link
        to="/"
        className="mr-2 flex items-center gap-2 font-medium text-foreground transition-colors hover:text-primary"
      >
        <img src="/logo-mark-dark.svg" alt="" className="hidden size-5 dark:block" />
        <img src="/logo-mark-light.svg" alt="" className="block size-5 dark:hidden" />
        <span>acausal</span>
      </Link>

      {SECTIONS.map((s) => {
        const active = pathname.startsWith(s.segment)
        return (
          <Link
            key={s.to}
            to={s.to}
            className={cn(
              linkBase,
              active ? "bg-muted text-foreground" : "text-muted-foreground",
            )}
          >
            {s.label}
          </Link>
        )
      })}

      <div className="ml-auto flex items-center gap-2 text-xs">
        <a
          href="https://tessera.nightwork.dev"
          className={cn(linkBase, "hidden text-muted-foreground sm:inline-block")}
        >
          tessera
        </a>
        <a
          href="https://pin-derive.nightwork.dev"
          className={cn(linkBase, "hidden text-muted-foreground sm:inline-block")}
        >
          pin-derive
        </a>
        <a
          href="https://github.com/nightwork-dev/acausal"
          target="_blank"
          rel="noreferrer"
          className={cn(linkBase, "hidden text-muted-foreground sm:inline-block")}
        >
          github
        </a>
        <ThemePicker variant="compact" />
      </div>
    </header>
  )
}
