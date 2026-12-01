import { useTheme, type ThemeDef, type VoiceDef, type ThemeMode, type ResolvedMode } from "@workspace/ui/lib/theme"
import { cn } from "@workspace/ui/lib/utils"
import { ColorSwatch } from "@workspace/ui/components/color-swatch"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import { SunIcon, MoonIcon, MonitorIcon } from "lucide-react"
import { Hint } from "@workspace/ui/components/tooltip"
import { focusRing } from "@workspace/ui/lib/focus-ring"

/** The two colors a swatch shows for a theme, given the resolved appearance:
 *  its paper (light) or void (dark) surface, split against its signal. */
function swatchColors(def: ThemeDef, resolved: ResolvedMode): [string, string] {
  return [resolved === "light" ? def.paper : def.void, def.signal]
}

/** A voice's swatch borrows its native scheme's surface + signal. */
function voiceSwatchColors(
  def: VoiceDef,
  themes: readonly ThemeDef[],
  resolved: ResolvedMode,
): [string, string] {
  const scheme = themes.find((t) => t.className === def.schemeClassName)
  if (!scheme) return ["transparent", "transparent"]
  return swatchColors(scheme, resolved)
}

function ThemeSwatch({
  def,
  active,
  resolved,
  onClick,
}: {
  def: ThemeDef
  active: boolean
  resolved: ResolvedMode
  onClick: () => void
}) {
  return (
    <Hint label={`${def.label} — ${def.description}`}>
      <button
        type="button"
        onClick={onClick}
        aria-label={`${def.label} — ${def.description}`}
        aria-pressed={active}
        className={cn(
          `rounded-full transition-transform hover:scale-110 ${focusRing}`,
          active && "scale-110",
        )}
      >
        <ColorSwatch colors={swatchColors(def, resolved)} active={active} />
      </button>
    </Hint>
  )
}

/** Voice swatch: SQUARE (structure), where scheme swatches are circles
 *  (color). Shape is the axis legend — circle = color, square = structure. */
function VoiceSwatch({
  def,
  themes,
  active,
  resolved,
  onClick,
}: {
  def: VoiceDef
  themes: readonly ThemeDef[]
  active: boolean
  resolved: ResolvedMode
  onClick: () => void
}) {
  return (
    <Hint label={`${def.label} — ${def.description}`}>
      <button
        type="button"
        onClick={onClick}
        aria-label={`${def.label} — ${def.description}`}
        aria-pressed={active}
        className={cn(
          `rounded transition-transform hover:scale-110 ${focusRing}`,
          active && "scale-110",
        )}
      >
        <ColorSwatch
          colors={voiceSwatchColors(def, themes, resolved)}
          active={active}
          className="rounded"
        />
      </button>
    </Hint>
  )
}

/** The "no voice" swatch — an empty square with a diagonal cut. */
function NoVoiceSwatch({
  active,
  onClick,
}: {
  active: boolean
  onClick: () => void
}) {
  return (
    <Hint label="None — default instrument, scheme colors only">
      <button
        type="button"
        onClick={onClick}
        aria-label="None — default instrument, scheme colors only"
        aria-pressed={active}
        className={cn(
          `grid size-6 place-items-center rounded ring-1 ring-border transition-transform hover:scale-110 ${focusRing}`,
          active && "scale-110 ring-2 ring-primary",
        )}
      >
        <span className="block size-[1.15rem] rotate-45 border-t border-muted-foreground" />
      </button>
    </Hint>
  )
}

// ─── Mode toggle (light / system / dark) ─────────────────────────────────────
// A dense 3-segment control, orthogonal to the color swatches. "System" is
// reachable directly (not hidden behind a double-tap) so "follow OS" is a
// first-class choice. Theme-tokened, no raw palette.

const MODE_OPTIONS: { mode: ThemeMode; label: string; Icon: typeof SunIcon }[] = [
  { mode: "light", label: "Light", Icon: SunIcon },
  { mode: "system", label: "Follow system", Icon: MonitorIcon },
  { mode: "dark", label: "Dark", Icon: MoonIcon },
]

function ModeToggle({ className }: { className?: string }) {
  const { mode, setMode } = useTheme()

  return (
    <div
      role="radiogroup"
      aria-label="Appearance"
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full border border-border bg-muted/40 p-0.5",
        className,
      )}
    >
      {MODE_OPTIONS.map(({ mode: m, label, Icon }) => {
        const active = mode === m
        return (
          <Hint key={m} label={label}>
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={label}
              onClick={() => setMode(m)}
              className={cn(
                `grid size-6 place-items-center rounded-full transition-colors ${focusRing}`,
                active
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-3.5" strokeWidth={1.75} />
            </button>
          </Hint>
        )
      })}
    </div>
  )
}

/**
 * Theme picker. Two variants:
 *   - "inline"  (default): 7-swatch row + a mode toggle. Use where horizontal
 *     space is available (home page, showcase exhibit).
 *   - "compact": single current-theme swatch that opens a popover with the
 *     swatch grid AND the light/dark/system toggle. Use in tight chrome
 *     headers — survives narrow widths without overflow.
 *
 * In both variants a swatch is always the visible affordance, never a bare
 * palette icon: the swatch IS the picker's identity at every width. The swatch
 * previews the CURRENT mode's surface (light paper vs dark void).
 */
export function ThemePicker({
  className,
  variant = "inline",
}: {
  className?: string
  variant?: "inline" | "compact"
}) {
  const { theme, setTheme, current, themes, voice, setVoice, voices, resolvedMode } =
    useTheme()

  if (variant === "compact") {
    return (
      <Popover>
        <Hint label="Change theme and appearance">
          <PopoverTrigger
            render={
              <button
                type="button"
                aria-label="Change theme and appearance"
                className={cn(
                  "grid size-6 place-items-center rounded-full transition-transform hover:scale-110",
                  className,
                )}
              >
                <ColorSwatch colors={swatchColors(current, resolvedMode)} />
              </button>
            }
          />
        </Hint>
        <PopoverContent align="end" className="w-auto p-2.5">
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-col gap-1">
              <span className="text-2xs font-medium uppercase tracking-wider text-muted-foreground">
                Scheme
              </span>
              <div className="flex flex-wrap gap-1.5 max-w-[9.5rem]">
                {themes.map((t) => (
                  <ThemeSwatch
                    key={t.className}
                    def={t}
                    active={theme === t.className}
                    resolved={resolvedMode}
                    onClick={() => setTheme(t.className)}
                  />
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-2xs font-medium uppercase tracking-wider text-muted-foreground">
                Voice
              </span>
              <div className="flex flex-wrap gap-1.5 max-w-[9.5rem]">
                <NoVoiceSwatch active={voice === null} onClick={() => setVoice(null)} />
                {voices.map((v) => (
                  <VoiceSwatch
                    key={v.className}
                    def={v}
                    themes={themes}
                    active={voice === v.className}
                    resolved={resolvedMode}
                    onClick={() => setVoice(v.className)}
                  />
                ))}
              </div>
            </div>
            <div className="border-t border-border pt-2">
              <ModeToggle className="w-full justify-between" />
            </div>
          </div>
        </PopoverContent>
      </Popover>
    )
  }

  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-1.5">
          {themes.map((t) => (
            <ThemeSwatch
              key={t.className}
              def={t}
              active={theme === t.className}
              resolved={resolvedMode}
              onClick={() => setTheme(t.className)}
            />
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <NoVoiceSwatch active={voice === null} onClick={() => setVoice(null)} />
          {voices.map((v) => (
            <VoiceSwatch
              key={v.className}
              def={v}
              themes={themes}
              active={voice === v.className}
              resolved={resolvedMode}
              onClick={() => setVoice(v.className)}
            />
          ))}
        </div>
      </div>
      <div className="h-4 w-px bg-border" />
      <ModeToggle />
    </div>
  )
}

/**
 * Full theme picker with labels — for settings pages or the layout picker.
 * Leads with the light/dark/system toggle, then the labelled envelope list.
 */
export function ThemePickerExpanded({ className }: { className?: string }) {
  const { theme, setTheme, themes, voice, setVoice, voices, resolvedMode } =
    useTheme()

  return (
    <div className={cn("grid gap-2", className)}>
      <div className="flex items-center justify-between gap-2 px-1 pb-1">
        <span className="text-2xs font-medium uppercase tracking-wide text-muted-foreground">
          Appearance
        </span>
        <ModeToggle />
      </div>
      <span className="px-1 pt-1 text-2xs font-medium uppercase tracking-wide text-muted-foreground">
        Scheme — the colors
      </span>
      {themes.map((t) => (
        <button
          key={t.className}
          type="button"
          onClick={() => setTheme(t.className)}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors",
            "hover:bg-secondary",
            theme === t.className
              ? "bg-secondary ring-1 ring-primary/30"
              : "bg-transparent",
          )}
        >
          <ColorSwatch
            colors={swatchColors(t, resolvedMode)}
            size="sm"
            active={theme === t.className}
          />
          <span className="flex flex-col gap-0.5 min-w-0">
            <span className="text-xs font-medium truncate">{t.label}</span>
            <span className="text-2xs text-muted-foreground truncate">
              {t.description}
            </span>
          </span>
        </button>
      ))}
      <span className="px-1 pt-2 text-2xs font-medium uppercase tracking-wide text-muted-foreground">
        Voice — type, geometry, texture
      </span>
      <button
        type="button"
        onClick={() => setVoice(null)}
        className={cn(
          "flex items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors",
          "hover:bg-secondary",
          voice === null ? "bg-secondary ring-1 ring-primary/30" : "bg-transparent",
        )}
      >
        <span className="grid size-4 place-items-center rounded ring-1 ring-border">
          <span className="block size-2.5 rotate-45 border-t border-muted-foreground" />
        </span>
        <span className="flex flex-col gap-0.5 min-w-0">
          <span className="text-xs font-medium truncate">None</span>
          <span className="text-2xs text-muted-foreground truncate">
            Default instrument — scheme colors only
          </span>
        </span>
      </button>
      {voices.map((v) => (
        <button
          key={v.className}
          type="button"
          onClick={() => setVoice(v.className)}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors",
            "hover:bg-secondary",
            voice === v.className
              ? "bg-secondary ring-1 ring-primary/30"
              : "bg-transparent",
          )}
        >
          <ColorSwatch
            colors={voiceSwatchColors(v, themes, resolvedMode)}
            size="sm"
            active={voice === v.className}
            className="rounded"
          />
          <span className="flex flex-col gap-0.5 min-w-0">
            <span className="text-xs font-medium truncate">{v.label}</span>
            <span className="text-2xs text-muted-foreground truncate">
              {v.description}
            </span>
          </span>
        </button>
      ))}
    </div>
  )
}
