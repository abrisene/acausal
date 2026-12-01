import { useState, useEffect, useCallback, type ReactNode, type KeyboardEvent } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { cn } from "@workspace/ui/lib/utils"
import { SearchIcon } from "lucide-react"

/**
 * Parameterized command palette — Cmd+K search with keyboard navigation.
 *
 * The caller provides:
 *   - `onSearch`: async function that returns results for a query
 *   - `onSelect`: callback when a result is chosen
 *   - `renderResult`: how to render each result row
 *
 * Keyboard: Arrow Up/Down to navigate, Enter to select, Escape to close.
 * Debounced search (200ms). Min 2 chars before searching.
 *
 * Usage:
 *   <CommandPalette
 *     open={open}
 *     onOpenChange={setOpen}
 *     onSearch={async (q) => api.search(q)}
 *     onSelect={(item) => navigate({ to: `/items/${item.id}` })}
 *     renderResult={(item) => <span>{item.name}</span>}
 *     placeholder="Search items..."
 *   />
 */
export function CommandPalette<T extends { id: string }>({
  open,
  onOpenChange,
  onSearch,
  onSelect,
  renderResult,
  placeholder = "Search...",
  emptyMessage = "No results found",
  promptMessage = "Type to search...",
  minChars = 2,
  debounceMs = 200,
  title = "Search",
  className,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Async search function. Called with the query string, returns an array of results. */
  onSearch: (query: string) => Promise<T[]>
  /** Called when user selects a result (Enter or click). */
  onSelect: (item: T) => void
  /** Render a single result row. Receives the item and whether it's currently highlighted. */
  renderResult: (item: T, active: boolean) => ReactNode
  placeholder?: string
  emptyMessage?: string
  promptMessage?: string
  minChars?: number
  debounceMs?: number
  title?: string
  className?: string
}) {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<T[]>([])
  const [selectedIndex, setSelectedIndex] = useState(0)

  // Reset on close
  useEffect(() => {
    if (!open) {
      setQuery("")
      setResults([])
      setSelectedIndex(0)
    }
  }, [open])

  // Debounced search
  useEffect(() => {
    if (query.length < minChars) {
      setResults([])
      return
    }

    const timer = setTimeout(async () => {
      try {
        const data = await onSearch(query)
        setResults(data)
        setSelectedIndex(0)
      } catch {
        setResults([])
      }
    }, debounceMs)

    return () => clearTimeout(timer)
  }, [query, minChars, debounceMs, onSearch])

  const handleSelect = useCallback(
    (item: T) => {
      onOpenChange(false)
      onSelect(item)
    },
    [onOpenChange, onSelect],
  )

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setSelectedIndex((i) => (i < results.length - 1 ? i + 1 : 0))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setSelectedIndex((i) => (i > 0 ? i - 1 : results.length - 1))
    } else if (e.key === "Enter" && results[selectedIndex]) {
      e.preventDefault()
      handleSelect(results[selectedIndex])
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("gap-0 p-0 sm:max-w-lg", className)}>
        <DialogHeader className="sr-only">
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="flex items-center border-b px-3">
          <SearchIcon className="mr-2 size-4 shrink-0 text-muted-foreground" />
          <Input
            placeholder={placeholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className="border-0 bg-transparent focus-visible:ring-0"
            autoFocus
          />
        </div>
        {results.length > 0 && (
          <div className="max-h-72 overflow-y-auto p-2">
            {results.map((result, index) => (
              <button
                key={result.id}
                type="button"
                className={cn(
                  "flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors",
                  index === selectedIndex
                    ? "bg-accent text-accent-foreground"
                    : "hover:bg-muted",
                )}
                onClick={() => handleSelect(result)}
                onMouseEnter={() => setSelectedIndex(index)}
              >
                {renderResult(result, index === selectedIndex)}
              </button>
            ))}
          </div>
        )}
        {query.length >= minChars && results.length === 0 && (
          <div className="p-8 text-center text-sm text-muted-foreground">
            {emptyMessage}
          </div>
        )}
        {query.length < minChars && (
          <div className="p-8 text-center text-sm text-muted-foreground">
            {promptMessage}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

/**
 * Hook to register Cmd+K (Mac) / Ctrl+K (Win) to open a command palette.
 * Returns [open, setOpen] state.
 */
export function useCommandPalette(): [boolean, (open: boolean) => void] {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    function handleKey(e: globalThis.KeyboardEvent) {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((v) => !v)
      }
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [])

  return [open, setOpen]
}
