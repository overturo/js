// The language a decision opens in. An integrator may name one;
// otherwise the host page's own declared language (`<html lang>`) is passed.
// Either way it only selects among the flow's languages: the server never
// shows a flow in a language it lacks, and falls back to the person's
// browser languages, then the flow's original language.

/** The host page's declared language, or undefined outside a browser or when the page declares none. */
export function hostLanguage(): string | undefined {
  if (typeof document === "undefined") return undefined
  const lang = document.documentElement?.getAttribute("lang")?.trim()
  return lang ? lang : undefined
}

/** Adds `locale=<language>` to a decision URL when a language is given (the integrator's, else the host page's). */
export function withLocale(url: string, locale?: string): string {
  const language = (locale ?? hostLanguage())?.trim()
  if (!language) return url
  const separator = url.includes("?") ? "&" : "?"
  return `${url}${separator}locale=${encodeURIComponent(language)}`
}

/** The host page's mode, as a decision address carries it. */
export type HostTheme = "light" | "dark"

/**
 * Adds `theme=light|dark` to a decision URL: the host page's mode. Only a flow
 * set to follow the device uses it (a flow set to light or dark keeps its
 * own); any other value is never sent.
 */
export function withHostTheme(url: string, theme?: string): string {
  if (theme !== "light" && theme !== "dark") return url
  const separator = url.includes("?") ? "&" : "?"
  return `${url}${separator}theme=${theme}`
}
