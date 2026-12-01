"use client"

import { useCallback } from "react"
import { ChevronRight, File, Folder } from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"

export interface TreeNode {
  id: string
  label: string
  icon?: string // lucide icon name hint -- component uses Folder/File defaults
  children?: TreeNode[]
  isExpanded?: boolean
}

export interface TreeViewProps {
  nodes: TreeNode[]
  selection?: string | null
  onSelect?: (id: string) => void
  onToggle?: (id: string) => void
  indentWidth?: number
  className?: string
}

function TreeView({
  nodes,
  selection = null,
  onSelect,
  onToggle,
  indentWidth = 16,
  className,
}: TreeViewProps) {
  return (
    <div
      data-slot="tree-view"
      className={cn(
        "overflow-y-auto rounded-md border border-border bg-white/[0.02]",
        className,
      )}
    >
      <div className="py-1">
        {nodes.map((node) => (
          <TreeNodeRow
            key={node.id}
            node={node}
            selection={selection}
            onSelect={onSelect}
            onToggle={onToggle}
            depth={0}
            indentWidth={indentWidth}
          />
        ))}
      </div>
    </div>
  )
}

interface TreeNodeRowProps {
  node: TreeNode
  selection: string | null
  onSelect?: (id: string) => void
  onToggle?: (id: string) => void
  depth: number
  indentWidth: number
}

function TreeNodeRow({
  node,
  selection,
  onSelect,
  onToggle,
  depth,
  indentWidth,
}: TreeNodeRowProps) {
  const isLeaf = !node.children || node.children.length === 0
  const isSelected = selection === node.id
  const isExpanded = node.isExpanded ?? false

  const handleSelect = useCallback(() => {
    onSelect?.(node.id)
  }, [node.id, onSelect])

  const handleToggle = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation()
      onToggle?.(node.id)
    },
    [node.id, onToggle],
  )

  return (
    <div>
      {/* Row */}
      <div
        className={cn(
          "flex items-center gap-1 px-1.5 py-0.5 cursor-pointer transition-colors",
          isSelected ? "bg-primary/10" : "hover:bg-white/[0.03]",
        )}
        onClick={handleSelect}
      >
        {/* Indent guides */}
        {Array.from({ length: depth }, (_, d) => (
          <div
            key={d}
            className="shrink-0 flex justify-center"
            style={{ width: indentWidth }}
          >
            <div className="w-px h-full bg-border/20" style={{ minHeight: 16 }} />
          </div>
        ))}

        {/* Disclosure chevron */}
        {!isLeaf ? (
          <button
            className="shrink-0 flex items-center justify-center w-3 h-3 text-muted-foreground hover:text-foreground transition-transform"
            onClick={handleToggle}
          >
            <ChevronRight
              className={cn(
                "h-[7px] w-[7px] transition-transform duration-150",
                isExpanded && "rotate-90",
              )}
              strokeWidth={2.5}
            />
          </button>
        ) : (
          <div className="shrink-0 w-3" />
        )}

        {/* Icon */}
        <div className="shrink-0 w-3.5 flex items-center justify-center">
          {isLeaf ? (
            <File
              className={cn(
                "h-[9px] w-[9px]",
                isSelected ? "text-primary" : "text-muted-foreground",
              )}
              strokeWidth={2}
            />
          ) : (
            <Folder
              className={cn(
                "h-[9px] w-[9px]",
                isSelected ? "text-primary" : "text-muted-foreground",
              )}
              strokeWidth={2}
            />
          )}
        </div>

        {/* Label */}
        <span
          className={cn(
            "font-mono text-[10px] truncate leading-none",
            isSelected ? "text-primary font-semibold" : "text-foreground",
          )}
        >
          {node.label}
        </span>
      </div>

      {/* Children */}
      {isExpanded && !isLeaf && (
        <div>
          {node.children!.map((child) => (
            <TreeNodeRow
              key={child.id}
              node={child}
              selection={selection}
              onSelect={onSelect}
              onToggle={onToggle}
              depth={depth + 1}
              indentWidth={indentWidth}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export { TreeView }
