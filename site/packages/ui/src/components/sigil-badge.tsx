/*
 * Sigil's Badge: the stock Badge API (variant names, `badgeVariants`,
 * `render`) drawn through Chip, the one small-pill primitive, at its xs size
 * (owner decision, 2026-11-16, decision 7: stock badge.tsx stays as shadcn ships it,
 * and this addition lives beside it). Sigil code imports Badge from here.
 */
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cn } from "@workspace/ui/lib/utils"
import { chipClassName } from "@workspace/ui/components/chip"

// A static badge and a Chip at the same tone read the same.
//   default -> primary, solid      secondary -> muted, solid
//   destructive -> destructive, soft   outline -> muted, outline
//   ghost / link: borderless, for inline use.

type BadgeVariant = "default" | "secondary" | "destructive" | "outline" | "ghost" | "link"

const EXTRA =
  "group/badge has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive [a]:hover:opacity-80"

function badgeVariants({ variant = "default", className }: { variant?: BadgeVariant | null; className?: string } = {}) {
  const base = { size: "xs" as const }
  switch (variant ?? "default") {
    case "secondary":
      return chipClassName({ ...base, tone: "muted", appearance: "solid", className: cn(EXTRA, className) })
    case "destructive":
      return chipClassName({ ...base, tone: "destructive", appearance: "soft", className: cn(EXTRA, className) })
    case "outline":
      return chipClassName({ ...base, tone: "muted", appearance: "outline", className: cn(EXTRA, className) })
    case "ghost":
      return chipClassName({ ...base, tone: "muted", appearance: "outline", className: cn(EXTRA, "border-transparent hover:bg-muted", className) })
    case "link":
      return chipClassName({ ...base, tone: "primary", appearance: "outline", className: cn(EXTRA, "border-transparent underline-offset-4 hover:underline", className) })
    case "default":
    default:
      return chipClassName({ ...base, tone: "primary", appearance: "solid", className: cn(EXTRA, className) })
  }
}

function Badge({
  className,
  variant = "default",
  render,
  ...props
}: useRender.ComponentProps<"span"> & { variant?: BadgeVariant | null }) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">({ className: badgeVariants({ variant, className }) }, props),
    render,
    state: { slot: "badge", variant },
  })
}

export { Badge, badgeVariants }
