import { useState } from "react"
import { CheckIcon, CopyIcon } from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import { CODE_LANGS, useCodeLang, type CodeLang } from "@/lib/code-lang"

interface MultiLangCodeProps {
  snippets: Record<CodeLang, string>
  title?: string
}

export function MultiLangCode({ snippets, title }: MultiLangCodeProps) {
  const [lang, setLang] = useCodeLang()
  const [copied, setCopied] = useState(false)
  const code = snippets[lang]

  const copy = () => {
    navigator.clipboard?.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border bg-muted/40 px-3 py-1.5">
        <div className="flex items-center gap-1">
          {CODE_LANGS.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => setLang(l.id)}
              className={cn(
                "rounded px-2 py-0.5 font-mono text-xs transition-colors",
                lang === l.id
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {l.label}
            </button>
          ))}
          {title ? (
            <span className="ml-2 font-mono text-xs text-muted-foreground">{title}</span>
          ) : null}
        </div>
        <button
          type="button"
          onClick={copy}
          className="flex items-center gap-1 rounded px-2 py-0.5 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          {copied ? <CheckIcon className="size-3 text-primary" /> : <CopyIcon className="size-3" />}
          {copied ? "copied" : "copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-foreground">
        <code>{code}</code>
      </pre>
    </div>
  )
}
