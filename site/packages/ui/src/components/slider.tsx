import { useCallback, useState } from "react"
import { Slider as SliderPrimitive } from "@base-ui/react/slider"

import { cn } from "@workspace/ui/lib/utils"

/**
 * base-ui positions an edge-aligned thumb from the control's measured size and keeps it
 * `visibility: hidden` until it has a number. A slider that mounts while its container
 * is not laid out (a deck slide that is `hidden`, a closed tab panel) measures 0, and
 * base-ui never measures again, so the thumb stays hidden and keyboard users cannot
 * reach it. This returns a ref for the control and a key for the thumbs: when the
 * control first gets a size after mounting unmeasured, the key changes and the thumbs
 * remount and measure.
 */
function useThumbMeasure() {
  const [measured, setMeasured] = useState(0)
  const ref = useCallback((control: HTMLElement | null) => {
    if (!control || control.getBoundingClientRect().width > 0) return undefined
    const observer = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width > 0) {
        setMeasured((n) => n + 1)
        observer.disconnect()
      }
    })
    observer.observe(control)
    return () => observer.disconnect()
  }, [])
  return { ref, thumbKey: measured }
}

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  ...props
}: SliderPrimitive.Root.Props) {
  const thumbValues = Array.isArray(value)
    ? value
    : value !== undefined
      ? [value]
      : Array.isArray(defaultValue)
        ? defaultValue
        : defaultValue !== undefined
          ? [defaultValue]
          : [min]

  const { ref: controlRef, thumbKey } = useThumbMeasure()

  return (
    <SliderPrimitive.Root
      className={cn("data-horizontal:w-full data-vertical:h-full", className)}
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      thumbAlignment="edge"
      {...props}
    >
      <SliderPrimitive.Control ref={controlRef} className="relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-vertical:h-full data-vertical:min-h-40 data-vertical:w-auto data-vertical:flex-col">
        <SliderPrimitive.Track
          data-slot="slider-track"
          className="relative grow overflow-hidden rounded-md bg-muted select-none data-horizontal:h-1 data-horizontal:w-full data-vertical:h-full data-vertical:w-1"
        >
          <SliderPrimitive.Indicator
            data-slot="slider-range"
            className="bg-primary select-none data-horizontal:h-full data-vertical:w-full"
          />
        </SliderPrimitive.Track>
        {Array.from({ length: thumbValues.length }, (_, index) => (
          <SliderPrimitive.Thumb
            data-slot="slider-thumb"
            key={`${index}-${thumbKey}`}
            className="relative block size-3 shrink-0 rounded-md border border-ring bg-white ring-ring/30 transition-[color,box-shadow] select-none after:absolute after:-inset-2 hover:ring-2 focus-visible:ring-2 focus-visible:outline-hidden active:ring-2 disabled:pointer-events-none disabled:opacity-50"
          />
        ))}
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  )
}

export { Slider }
