import { afterEach, describe, expect, it } from "vitest"
import { hostLanguage, withLocale } from "../src/locale"
import { createEmbed } from "../src/embed"
import { Decisions } from "../src/decisions"

// A decision opens in the integrator's language, else the host
// page's declared one; the server selects among the flow's languages.
describe("decision language", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("lang")
    document.body.innerHTML = ""
  })

  it("reads the host page's declared language", () => {
    expect(hostLanguage()).toBeUndefined()
    document.documentElement.setAttribute("lang", "pt-BR")
    expect(hostLanguage()).toBe("pt-BR")
  })

  it("adds the integrator's language, else the host page's, else nothing", () => {
    expect(withLocale("https://trust.example/decisions/tok")).toBe("https://trust.example/decisions/tok")
    document.documentElement.setAttribute("lang", "de")
    expect(withLocale("https://trust.example/decisions/tok")).toBe("https://trust.example/decisions/tok?locale=de")
    expect(withLocale("https://trust.example/decisions/tok?theme=dark", "fr")).toBe("https://trust.example/decisions/tok?theme=dark&locale=fr")
  })

  it("opens the embedded frame in the language given", () => {
    document.body.innerHTML = '<div id="slot"></div>'
    createEmbed("https://trust.example", { sessionToken: "tok_1", container: "#slot", locale: "fr" })
    expect(document.querySelector("iframe")?.getAttribute("src")).toBe("https://trust.example/accord/embed/tok_1?locale=fr")
  })

  it("builds a decision URL in the host page's language", () => {
    document.documentElement.setAttribute("lang", "es")
    const decisions = new Decisions({ api: {} as never, flowBaseUrl: "https://trust.example" })
    expect(decisions.url({ token: "tok_2" as never, mode: "embed" })).toBe("https://trust.example/decisions/tok_2/embed?locale=es")
    expect(decisions.url({ token: "tok_2" as never, locale: "it" })).toBe("https://trust.example/decisions/tok_2?locale=it")
  })
})
