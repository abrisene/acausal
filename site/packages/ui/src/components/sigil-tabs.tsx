import { Tabs, TabsContent, TabsList, TabsTrigger as StockTabsTrigger, tabsListVariants } from "@workspace/ui/components/tabs"
import { cn } from "@workspace/ui/lib/utils"

/*
 * Sigil's Tabs: stock Tabs (tabs.tsx stays as shadcn ships it) with one change. A tab that is not chosen is
 * secondary text (text-muted-foreground, 7:1 on the page), in light mode as in dark. Stock paints it in the
 * foreground at 60 percent in light mode, a strength no theme checks: 3.4:1 on the tab list, under the 4.5:1
 * floor, in every scheme (measured 2026-11-20). The chosen tab and hover stay the foreground.
 *
 * Sigil code imports Tabs from here. The design rules (rule `stock-import`) name any file that imports the
 * stock file instead.
 */

type TabsTriggerProps = Parameters<typeof StockTabsTrigger>[0]

function TabsTrigger({ className, ...props }: TabsTriggerProps) {
  return <StockTabsTrigger className={cn("text-muted-foreground", className)} {...props} />
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
