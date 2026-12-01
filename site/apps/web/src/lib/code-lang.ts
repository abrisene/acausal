import { useSyncExternalStore } from "react"

export type CodeLang = "js" | "rust" | "python"

export const CODE_LANGS: { id: CodeLang; label: string }[] = [
  { id: "js", label: "JavaScript" },
  { id: "rust", label: "Rust" },
  { id: "python", label: "Python" },
]

const STORAGE_KEY = "acausal-code-lang"
let currentLang: CodeLang = "js"
const listeners = new Set<() => void>()

function subscribe(cb: () => void): () => void {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export function initCodeLang(): void {
  if (typeof window === "undefined") return
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === "js" || saved === "rust" || saved === "python") {
      currentLang = saved
      listeners.forEach((fn) => fn())
    }
  } catch {
    // ignore storage errors
  }
}

export function setCodeLang(next: CodeLang): void {
  if (next === currentLang) return
  currentLang = next
  try {
    localStorage.setItem(STORAGE_KEY, next)
  } catch {
    // ignore storage errors
  }
  listeners.forEach((fn) => fn())
}

export function useCodeLang(): [CodeLang, (next: CodeLang) => void] {
  const lang = useSyncExternalStore(
    subscribe,
    () => currentLang,
    () => "js" as CodeLang,
  )
  return [lang, setCodeLang]
}
