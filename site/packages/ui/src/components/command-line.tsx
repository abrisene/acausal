"use client"

import { CopyButton } from "@workspace/ui/components/copy-button"
import { cn } from "@workspace/ui/lib/utils"

/**
 * One shell command you are meant to run: a `$` prompt, the command in the
 * data register (mono), and a copy button. The prompt is not selectable, so
 * a hand-selected copy pastes clean too. Used for every command on the site's
 * docs and home pages.
 */
export function CommandLine({ command, className }: { command: string; className?: string }) {
  return (
    <div
      data-slot="command-line"
      className={cn(
        "group/command flex min-w-0 items-center gap-2 rounded-md border border-border bg-muted/40 py-1.5 pr-1.5 pl-3 font-mono text-[13px]",
        className,
      )}
    >
      <span aria-hidden="true" className="text-muted-foreground select-none">
        $
      </span>
      <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap [scrollbar-width:none]">{command}</code>
      <CopyButton text={command} label={`Copy: ${command}`} className="shrink-0" />
    </div>
  )
}
