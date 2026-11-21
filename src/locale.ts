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
