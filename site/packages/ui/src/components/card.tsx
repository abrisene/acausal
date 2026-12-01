import * as React from "react"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@workspace/ui/lib/utils"

const cardSpacing = cva("", {
  variants: { size: { default: "[--card-spacing:--spacing(4)]", sm: "[--card-spacing:--spacing(3)]" } },
  defaultVariants: { size: "default" },
})

function Card({
  className,
  size = "default",
  ...props
}: React.ComponentProps<"div"> & { size?: "default" | "sm" }) {
  return (
    <div
      data-slot="card"
      data-size={size}
      className={cn(
        "group/card flex flex-col gap-(--card-spacing) overflow-hidden rounded-lg bg-card py-(--card-spacing) text-xs/relaxed text-card-foreground ring-1 ring-foreground/10 has-[>img:first-child]:pt-0 *:[img:first-child]:rounded-t-lg *:[img:last-child]:rounded-b-lg",
        cardSpacing({ size }),
        className
      )}
      {...props}
    />
  )
}

// The micro-label: uppercase, letter-tracked, monospaced. It heads a group of
// controls or content (SectionHeader, ExhibitCard, a stats card) or names a
// field. One CVA is the only source of the style. Data that happens to be mono
// uppercase (readouts, codes, kbd) is not a label and does not use it.
const cardLabelVariants = cva("font-mono uppercase", {
  variants: {
    size: { xs: "text-2xs", sm: "text-2xs", md: "text-[11px]", lg: "text-xs" },
    tone: {
      muted: "text-muted-foreground",
      foreground: "text-foreground",
      primary: "text-primary-text",
    },
    weight: { normal: "font-normal", medium: "font-medium", semibold: "font-semibold" },
    tracking: { wide: "tracking-wide", wider: "tracking-wider", widest: "tracking-widest" },
  },
  defaultVariants: { size: "sm", tone: "muted", weight: "semibold", tracking: "widest" },
})

type CardLabelProps = useRender.ComponentProps<"span"> & VariantProps<typeof cardLabelVariants>

/** Pass `render={<h3 />}` (or h2, p, label) when the label is a heading or field name. */
function CardLabel({ className, size, tone, weight, tracking, render, ...props }: CardLabelProps) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      { "data-slot": "card-label", className: cardLabelVariants({ size, tone, weight, tracking, className }) } as React.ComponentProps<"span">,
      props
    ),
    render,
  })
}

/** The label over an editor pane or an inspector group: a CardLabel at medium weight and wide tracking, spaced from what it heads, after an optional icon. */
function PaneLabel({ icon, className, children, ...props }: Omit<CardLabelProps, "render" | "weight" | "tracking"> & { icon?: React.ReactNode }) {
  return (
    <CardLabel weight="medium" tracking="wide" render={<div />} className={cn("mb-3 flex items-center gap-1.5 [&>svg]:size-3", className)} {...props}>
      {icon}
      {children}
    </CardLabel>
  )
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "group/card-header @container/card-header grid auto-rows-min items-start gap-1 rounded-t-lg px-(--card-spacing) has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:pb-(--card-spacing)",
        className
      )}
      {...props}
    />
  )
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-title"
      className={cn("text-sm font-medium", className)}
      {...props}
    />
  )
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-description"
      className={cn("text-xs/relaxed text-muted-foreground", className)}
      {...props}
    />
  )
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        "col-start-2 row-span-2 row-start-1 self-start justify-self-end",
        className
      )}
      {...props}
    />
  )
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-content"
      className={cn("px-(--card-spacing)", className)}
      {...props}
    />
  )
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        "flex items-center rounded-b-lg px-(--card-spacing) [.border-t]:pt-(--card-spacing)",
        className
      )}
      {...props}
    />
  )
}

Card.Label = CardLabel

export {
  Card,
  CardLabel,
  cardLabelVariants,
  PaneLabel,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
}
export type { CardLabelProps }
