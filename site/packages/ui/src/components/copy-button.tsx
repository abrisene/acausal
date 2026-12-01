// A button that copies a piece of text. The icon turns to a check and the words (or, for the icon alone, the
// accessible name) say it landed, for a moment. `icon` is the small ghost button beside the thing copied (a code
// block, a key); `label` is an outline button that says what it copies ("Copy install line"), for a row of actions;
// `inline` is a quiet mono chip whose words are the thing itself, cut to fit ("add @sigil/knob"), for a header row.

import type { ComponentProps } from "react"
import { CheckIcon, CopyIcon } from "lucide-react"
import { Button } from "@workspace/ui/components/sigil-button"
import { useClipboard } from "@workspace/ui/hooks/use-clipboard"
import { cn } from "@workspace/ui/lib/utils"

type CopyButtonProps = Omit<ComponentProps<typeof Button>, "children" | "variant" | "size"> & {
  /** What the button copies. */
  text: string
  /** What it copies, in words: the accessible name of the icon, the words of the labelled form. */
  label: string
  /** Said for a moment after the copy lands. */
  done?: string
  appearance?: "icon" | "label" | "inline"
}

function CopyButton({ text, label, done = "Copied", appearance = "icon", className, onClick, ...props }: CopyButtonProps) {
  const { copy, copied } = useClipboard()
  const mark = copied ? <CheckIcon className="text-success-text" /> : <CopyIcon />
  // A caller's onClick runs first (to stop the click reaching a clickable card, say), then the copy.
  const press = (e: Parameters<NonNullable<CopyButtonProps["onClick"]>>[0]) => (onClick?.(e), void copy(text))
  if (appearance === "inline")
    return (
      <Button
        type="button"
        variant="ghost"
        data-slot="copy-button"
        className={cn(
          "h-auto min-w-0 gap-1 rounded-sm px-1.5 py-0.5 font-mono text-2xs font-normal text-muted-foreground hover:bg-foreground/10 hover:text-foreground pointer-coarse:min-h-11 [&_svg]:size-3 [&_svg]:shrink-0",
          className,
        )}
        onClick={press}
        {...props}
      >
        {copied ? <CheckIcon /> : <CopyIcon />}
        <span aria-live="polite" className="truncate">{copied ? done : label}</span>
      </Button>
    )
  if (appearance === "label")
    return (
      <Button type="button" variant="outline" size="sm" data-slot="copy-button" className={cn("pointer-coarse:h-11", className)} onClick={press} {...props}>
        {mark}
        <span aria-live="polite">{copied ? done : label}</span>
      </Button>
    )
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={copied ? done : label}
      data-slot="copy-button"
      // relative: the spoken "Copied" below is absolutely placed; without a placed button it lands against the page and,
      // inside a scrolling panel, makes the whole document taller than the screen.
      className={cn("relative size-7 text-muted-foreground hover:text-foreground pointer-coarse:size-11", className)}
      onClick={press}
      {...props}
    >
      {mark}
      {/* The name changes silently while focus stays put; this says it. */}
      <span aria-live="polite" className="sr-only">
        {copied ? done : ""}
      </span>
    </Button>
  )
}

export { CopyButton }
export type { CopyButtonProps }
