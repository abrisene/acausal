import * as React from "react"

import {
  Card as StockCard,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardLabel,
  cardLabelVariants,
  CardTitle,
  PaneLabel,
  type CardLabelProps,
} from "@workspace/ui/components/card"
import { panelFrame } from "@workspace/ui/lib/panel-frame"
import { cn } from "@workspace/ui/lib/utils"

/*
 * Sigil's Card: stock Card (card.tsx) framed by a border, not stock's ring
 * (owner decision, 2026-11-16, decision 4: panels are framed by a border). The parts
 * are re-exported unchanged, so Sigil code imports every Card part from
 * here; the design rules (rule `stock-import`) names a Sigil file that
 * imports the stock file.
 */

function Card({ className, ...props }: React.ComponentProps<typeof StockCard>) {
  return <StockCard className={cn("ring-0", panelFrame, className)} {...props} />
}

Card.Label = CardLabel

export {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardLabel,
  cardLabelVariants,
  CardTitle,
  PaneLabel,
}
export type { CardLabelProps }
