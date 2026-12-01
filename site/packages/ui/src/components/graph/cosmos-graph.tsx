"use client"

import * as React from "react"
import { cn } from "@workspace/ui/lib/utils"
import { useThemeColors } from "@workspace/ui/hooks/use-theme-colors"

import type { GraphEdge, GraphNode } from "@workspace/ui/components/graph/graph-canvas"

// ============================================================================
// Types
// ============================================================================

/**
 * cosmos.gl's PointShape enum, restated as a numeric union so the component's
 * public surface does not force consumers to import the library (which is
 * loaded lazily, client-side only — see the mount effect).
 */
const PointShape = {
  Circle: 0,
  Square: 1,
  Triangle: 2,
  Diamond: 3,
  Pentagon: 4,
  Hexagon: 5,
  Star: 6,
  Cross: 7,
  None: 8,
} as const

type PointShapeValue = (typeof PointShape)[keyof typeof PointShape]

/** Physics knobs, named for what they do rather than for cosmos's config keys. */
interface CosmosSimulation {
  /** Repulsion between points. cosmos default 0.1. */
  repulsion?: number
  /** Spring strength along links. cosmos default 1. */
  linkSpring?: number
  /** Rest length of a link. cosmos default 10. */
  linkDistance?: number
  /** Pull toward the centre. cosmos default 0. */
  gravity?: number
  /** Velocity decay per tick — higher is more viscous. cosmos default 0.85. */
  friction?: number
  /** Alpha decay; higher settles sooner. cosmos default 1000. */
  decay?: number
}

interface CosmosGraphHandle {
  /**
   * Transiently brighten and swell a set of node ids. Each call restarts the
   * decay for the ids it names; ids already pulsing are retimed, not queued.
   */
  pulse: (ids: readonly number[]) => void
  /** Frame the whole graph. */
  fitView: (duration?: number) => void
  /** Frame just these node ids. */
  fitViewByIds: (ids: readonly number[], duration?: number) => void
  /** Restart the layout. */
  restartSimulation: (alpha?: number) => void
  /** Stop the layout where it stands. */
  pauseSimulation: () => void
}

interface CosmosGraphProps {
  /** Same node shape graph-canvas takes, so a consumer can swap renderers by count. */
  nodes: readonly GraphNode[]
  /**
   * Same edge shape graph-canvas takes. `source`/`target` are **indices into
   * `nodes`**, matching graph-canvas's own convention (it reads
   * `state.nodes[edge.source]`), which is also what cosmos.gl's link buffer wants.
   */
  links: readonly GraphEdge[]
  /** Per-node fill. Any CSS hex/rgb string. Defaults to the theme's primary. */
  nodeColor?: (node: GraphNode, index: number) => string
  /** Per-node radius in cosmos point units. Defaults to 4. */
  nodeSize?: (node: GraphNode, index: number) => number
  /** Per-node shape. Defaults to Circle. */
  nodeShape?: (node: GraphNode, index: number) => PointShapeValue
  /** Label for the hover readout. Defaults to `node.label`. */
  nodeLabel?: (node: GraphNode, index: number) => string
  /** Per-link stroke. Defaults to a muted theme colour scaled by `weight`. */
  linkColor?: (link: GraphEdge, index: number) => string
  /** Node ids drawn with a focus ring. */
  selectedIds?: readonly number[]
  /**
   * Node ids kept at full opacity; everything else is greyed out. An empty or
   * absent list greys nothing.
   */
  highlightedIds?: readonly number[]
  /** Node id, or null when the click landed on empty space. */
  onNodeClick?: (id: number | null) => void
  /** Node id, or null when the pointer left every node. */
  onNodeHover?: (id: number | null) => void
  simulation?: CosmosSimulation
  /** Draw the label of the hovered node next to the pointer. Default true. */
  showHoverLabel?: boolean
  className?: string
}

// ============================================================================
// Colour plumbing
// ============================================================================

/** cosmos.gl takes colours as RGBA floats in 0..1, four per point. */
function toRgba(color: string, fallback: [number, number, number, number]): [number, number, number, number] {
  if (!color) return fallback
  if (color.startsWith("#")) {
    let h = color.slice(1)
    if (h.length === 3 || h.length === 4) h = h.split("").map((ch) => ch + ch).join("")
    if (h.length === 6 || h.length === 8) {
      const r = parseInt(h.slice(0, 2), 16) / 255
      const g = parseInt(h.slice(2, 4), 16) / 255
      const b = parseInt(h.slice(4, 6), 16) / 255
      const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1
      if ([r, g, b, a].every((n) => Number.isFinite(n))) return [r, g, b, a]
    }
    return fallback
  }
  if (color.startsWith("rgb")) {
    const nums = color.match(/[\d.]+/g)
    if (nums && nums.length >= 3) {
      return [Number(nums[0]) / 255, Number(nums[1]) / 255, Number(nums[2]) / 255, nums.length > 3 ? Number(nums[3]) : 1]
    }
  }
  return fallback
}

/**
 * `{ x: 0, y: 0 }` is the caller's "unset — scatter me" sentinel, the same
 * convention graph-canvas's normalizeNodes uses. Coincident points give the GPU
 * layout nothing to push apart, so unset nodes get a deterministic ring.
 */
function initialPositions(nodes: readonly GraphNode[], spaceSize: number): Float32Array {
  const out = new Float32Array(nodes.length * 2)
  const centre = spaceSize / 2
  const radius = spaceSize / 4
  for (let i = 0; i < nodes.length; i++) {
    const p = nodes[i].position
    const set = p && typeof p.x === "number" && typeof p.y === "number" && (p.x !== 0 || p.y !== 0)
    if (set) {
      out[i * 2] = centre + p.x
      out[i * 2 + 1] = centre + p.y
    } else {
      // A golden-angle spiral rather than a plain ring: a ring of 100k points
      // is a one-pixel circle, and the layout takes far longer to open it up.
      const angle = i * 2.399963229728653
      const r = radius * Math.sqrt((i + 1) / nodes.length)
      out[i * 2] = centre + Math.cos(angle) * r
      out[i * 2 + 1] = centre + Math.sin(angle) * r
    }
  }
  return out
}

// ============================================================================
// CosmosGraph
// ============================================================================

const SPACE_SIZE = 4096
const PULSE_MS = 900
const PULSE_SIZE_GAIN = 2.2

/**
 * A GPU force-directed graph over the same node/edge shape as graph-canvas.
 *
 * graph-canvas runs an O(n²) CPU repulsion loop, which is right up to a few
 * hundred nodes and hopeless past that. This renders and simulates on the GPU
 * (cosmos.gl / luma.gl, WebGL 2) and holds up into the hundreds of thousands.
 * Pick by node count; the data shape is identical either way.
 *
 * The library is imported lazily inside the mount effect: it touches WebGL at
 * module scope, so a static import would break server rendering.
 */
const CosmosGraph = React.forwardRef<CosmosGraphHandle, CosmosGraphProps>(function CosmosGraph(
  {
    nodes,
    links,
    nodeColor,
    nodeSize,
    nodeShape,
    nodeLabel,
    linkColor,
    selectedIds,
    highlightedIds,
    onNodeClick,
    onNodeHover,
    simulation,
    showHoverLabel = true,
    className,
  },
  ref,
) {
  const containerRef = React.useRef<HTMLDivElement>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the cosmos.gl Graph type only exists after the lazy import
  const graphRef = React.useRef<any>(null)
  const themeColors = useThemeColors()

  const [hovered, setHovered] = React.useState<{ id: number; x: number; y: number } | null>(null)

  // Node ids are the caller's, and need not be array indices; cosmos addresses
  // points by index, so every id crossing the boundary goes through this map.
  const indexById = React.useMemo(() => {
    const map = new Map<number, number>()
    for (let i = 0; i < nodes.length; i++) map.set(nodes[i].id, i)
    return map
  }, [nodes])

  const baseSizes = React.useMemo(() => {
    const out = new Float32Array(nodes.length)
    for (let i = 0; i < nodes.length; i++) out[i] = nodeSize ? nodeSize(nodes[i], i) : 4
    return out
  }, [nodes, nodeSize])

  const pointColors = React.useMemo(() => {
    const fallback = toRgba(themeColors.primary, [0.83, 0.66, 0.33, 1])
    const out = new Float32Array(nodes.length * 4)
    for (let i = 0; i < nodes.length; i++) {
      const [r, g, b, a] = nodeColor ? toRgba(nodeColor(nodes[i], i), fallback) : fallback
      out[i * 4] = r
      out[i * 4 + 1] = g
      out[i * 4 + 2] = b
      out[i * 4 + 3] = a
    }
    return out
  }, [nodes, nodeColor, themeColors.primary])

  const pointShapes = React.useMemo(() => {
    if (!nodeShape) return null
    const out = new Float32Array(nodes.length)
    for (let i = 0; i < nodes.length; i++) out[i] = nodeShape(nodes[i], i)
    return out
  }, [nodes, nodeShape])

  const linkBuffer = React.useMemo(() => {
    const out = new Float32Array(links.length * 2)
    for (let i = 0; i < links.length; i++) {
      out[i * 2] = links[i].source
      out[i * 2 + 1] = links[i].target
    }
    return out
  }, [links])

  const linkColors = React.useMemo(() => {
    const base = toRgba(themeColors.border, [0.3, 0.3, 0.3, 1])
    const out = new Float32Array(links.length * 4)
    for (let i = 0; i < links.length; i++) {
      const [r, g, b, a] = linkColor ? toRgba(linkColor(links[i], i), base) : base
      out[i * 4] = r
      out[i * 4 + 1] = g
      out[i * 4 + 2] = b
      out[i * 4 + 3] = linkColor ? a : a * Math.max(0.25, Math.min(1, links[i].weight))
    }
    return out
  }, [links, linkColor, themeColors.border])

  const positions = React.useMemo(() => initialPositions(nodes, SPACE_SIZE), [nodes])

  const highlightedIndices = React.useMemo(
    () => (highlightedIds?.length ? highlightedIds.map((id) => indexById.get(id)).filter((i): i is number => i != null) : undefined),
    [highlightedIds, indexById],
  )
  const outlinedIndices = React.useMemo(
    () => (selectedIds?.length ? selectedIds.map((id) => indexById.get(id)).filter((i): i is number => i != null) : undefined),
    [selectedIds, indexById],
  )

  // Callbacks reach the library through refs: cosmos takes them once, at
  // construction, and rebuilding the Graph to pick up a new closure would throw
  // away the settled layout.
  const handlersRef = React.useRef({ onNodeClick, onNodeHover, nodes, nodeLabel, showHoverLabel })
  handlersRef.current = { onNodeClick, onNodeHover, nodes, nodeLabel, showHoverLabel }

  // The constructor is async (it awaits a luma.gl device), so the effects below
  // can — and on first mount always do — run before `graphRef.current` exists.
  // Both the data and the config therefore live in refs, and a single `flush`
  // pushes whatever is current into whatever graph exists. The mount effect
  // calls it once the device is up; the data and config effects call it when
  // their inputs change. Without this the first paint is an empty canvas,
  // because nothing would re-run the data effect after construction finished.
  const dataRef = React.useRef({ positions, pointColors, baseSizes, pointShapes, linkBuffer, linkColors })
  dataRef.current = { positions, pointColors, baseSizes, pointShapes, linkBuffer, linkColors }

  const configRef = React.useRef<Record<string, unknown>>({})
  configRef.current = {
    hoveredPointRingColor: themeColors.ring,
    outlinedPointRingColor: themeColors.foreground,
    linkDefaultColor: themeColors.border,
    highlightedPointIndices: highlightedIndices,
    outlinedPointIndices: outlinedIndices,
    simulationRepulsion: simulation?.repulsion,
    simulationLinkSpring: simulation?.linkSpring,
    simulationLinkDistance: simulation?.linkDistance,
    simulationGravity: simulation?.gravity,
    simulationFriction: simulation?.friction,
    simulationDecay: simulation?.decay,
  }

  // STRUCTURE and APPEARANCE are pushed separately, and that split is load
  // bearing. `setPointPositions` re-seeds the layout: pushing it when only a
  // colour changed throws away a settled graph and restarts the simulation, so
  // a selection click or a re-solve would visibly scatter the view. Positions
  // and links move only when the node/link arrays themselves change identity;
  // colours, sizes and shapes are Float32Array writes on top of whatever the
  // layout currently is.
  const flushStructure = React.useCallback(() => {
    const graph = graphRef.current
    if (!graph) return
    const data = dataRef.current
    graph.setPointPositions(data.positions)
    graph.setLinks(data.linkBuffer)
    graph.render()
  }, [])

  const flushAppearance = React.useCallback(() => {
    const graph = graphRef.current
    if (!graph) return
    const data = dataRef.current
    graph.setPointColors(data.pointColors)
    graph.setPointSizes(data.baseSizes)
    if (data.pointShapes) graph.setPointShapes(data.pointShapes)
    graph.setLinkColors(data.linkColors)
    graph.render()
  }, [])

  const flushConfig = React.useCallback(() => {
    graphRef.current?.setConfigPartial(configRef.current)
  }, [])

  // --- Mount / unmount: the only place the library is touched directly. ------
  React.useEffect(() => {
    const container = containerRef.current
    if (!container) return
    let disposed = false

    void (async () => {
      const { Graph } = await import("@cosmos.gl/graph")
      if (disposed) return
      const graph = new Graph(container, {
        spaceSize: SPACE_SIZE,
        backgroundColor: [0, 0, 0, 0],
        pointGreyoutOpacity: 0.12,
        linkGreyoutOpacity: 0.05,
        renderHoveredPointRing: true,
        enableDrag: true,
        fitViewOnInit: true,
        scalePointsOnZoom: true,
        onPointClick: (index: number) => {
          const node = handlersRef.current.nodes[index]
          handlersRef.current.onNodeClick?.(node ? node.id : null)
        },
        onBackgroundClick: () => handlersRef.current.onNodeClick?.(null),
        onPointMouseOver: (index: number, pointPosition: [number, number]) => {
          const node = handlersRef.current.nodes[index]
          if (!node) return
          handlersRef.current.onNodeHover?.(node.id)
          if (!handlersRef.current.showHoverLabel) return
          const screen = graph.spaceToScreenPosition(pointPosition)
          setHovered({ id: node.id, x: screen[0], y: screen[1] })
        },
        onPointMouseOut: () => {
          handlersRef.current.onNodeHover?.(null)
          setHovered(null)
        },
        onZoomStart: () => setHovered(null),
      })
      graphRef.current = graph
      // The device is up and the queue has drained: push whatever the props
      // currently say. This is the first paint.
      flushConfig()
      flushStructure()
      flushAppearance()
    })()

    return () => {
      disposed = true
      graphRef.current?.destroy()
      graphRef.current = null
    }
  }, [flushConfig, flushStructure, flushAppearance])

  // --- Structure: positions and links (re-seeds the layout) -----------------
  React.useEffect(() => {
    flushStructure()
  }, [positions, linkBuffer, flushStructure])

  // --- Appearance: colours, sizes, shapes (the layout is left alone) --------
  React.useEffect(() => {
    flushAppearance()
  }, [pointColors, baseSizes, pointShapes, linkColors, flushAppearance])

  // --- Config: theme, highlighting, physics ---------------------------------
  React.useEffect(() => {
    flushConfig()
  }, [themeColors, highlightedIndices, outlinedIndices, simulation, flushConfig])

  // --- Imperative handle ----------------------------------------------------
  const pulseRef = React.useRef<{ frame: number; started: Map<number, number> }>({ frame: 0, started: new Map() })

  React.useEffect(() => {
    const pulse = pulseRef.current
    return () => {
      if (pulse.frame) cancelAnimationFrame(pulse.frame)
      pulse.frame = 0
      pulse.started.clear()
    }
  }, [])

  React.useImperativeHandle(
    ref,
    (): CosmosGraphHandle => ({
      pulse: (ids) => {
        const graph = graphRef.current
        if (!graph || ids.length === 0) return
        const pulse = pulseRef.current
        const now = performance.now()
        for (const id of ids) {
          const index = indexById.get(id)
          if (index != null) pulse.started.set(index, now)
        }
        if (pulse.frame) return

        const step = () => {
          // Read the CURRENT base sizes each frame, not the ones captured when
          // the pulse started. A pulse outlives the render that began it — a
          // second update mid-decay gives the nodes new base sizes, and a stale
          // capture would fight it and settle the graph back to old sizes.
          const base = dataRef.current.baseSizes
          const t = performance.now()
          let live = false
          const sizes = new Float32Array(base)
          // Rewrite only the indices that are pulsing; the rest of the buffer
          // already holds their base size.
          for (const [index, start] of pulse.started) {
            if (index >= sizes.length) {
              pulse.started.delete(index)
              continue
            }
            const progress = (t - start) / PULSE_MS
            if (progress >= 1) {
              pulse.started.delete(index)
              continue
            }
            // Fast rise, slow fall — the eye catches the leading edge.
            const shape = progress < 0.15 ? progress / 0.15 : 1 - (progress - 0.15) / 0.85
            sizes[index] = base[index] * (1 + (PULSE_SIZE_GAIN - 1) * shape)
            live = true
          }
          graphRef.current?.setPointSizes(sizes)
          graphRef.current?.render(undefined, 0)
          pulse.frame = live ? requestAnimationFrame(step) : 0
        }
        pulse.frame = requestAnimationFrame(step)
      },
      fitView: (duration) => graphRef.current?.fitView(duration),
      fitViewByIds: (ids, duration) => {
        const indices = ids.map((id) => indexById.get(id)).filter((i): i is number => i != null)
        if (indices.length) graphRef.current?.fitViewByPointIndices(indices, duration)
      },
      restartSimulation: (alpha) => graphRef.current?.start(alpha),
      pauseSimulation: () => graphRef.current?.pause(),
    }),
    [indexById],
  )

  const hoveredLabel =
    hovered == null
      ? null
      : (() => {
          const index = indexById.get(hovered.id)
          if (index == null) return null
          const node = nodes[index]
          return nodeLabel ? nodeLabel(node, index) : node.label
        })()

  return (
    <div
      ref={containerRef}
      data-slot="cosmos-graph"
      className={cn("relative h-full w-full overflow-hidden", className)}
    >
      {showHoverLabel && hovered && hoveredLabel ? (
        <div
          className="pointer-events-none absolute z-10 -translate-y-1/2 translate-x-3 rounded-sm border border-border bg-card/90 px-1.5 py-0.5 font-mono text-[11px] text-foreground"
          style={{ left: hovered.x, top: hovered.y }}
        >
          {hoveredLabel}
        </div>
      ) : null}
    </div>
  )
})

export { CosmosGraph, PointShape }
export type {
  CosmosGraphProps,
  CosmosGraphHandle,
  CosmosSimulation,
  PointShapeValue,
  GraphNode,
  GraphEdge,
}
