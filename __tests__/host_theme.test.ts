import { afterEach, describe, expect, it } from "vitest"
import { withHostTheme } from "../src/locale"
import { createEmbed } from "../src/embed"
import { Decisions } from "../src/decisions"
import { ELEMENT_NAME } from "../src/elements"

// The host page's mode (light or dark) travels on every decision address, so
// a flow set to follow the device can match the page around its frame. Only
// the two values are ever sent.
describe("host page mode", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("lang")
    document.body.innerHTML = ""
  })

  it("adds light or dark, and nothing else", () => {
    expect(withHostTheme("https://trust.example/decisions/tok", "dark")).toBe("https://trust.example/decisions/tok?theme=dark")
    expect(withHostTheme("https://trust.example/decisions/tok?locale=fr", "light")).toBe("https://trust.example/decisions/tok?locale=fr&theme=light")
    expect(withHostTheme("https://trust.example/decisions/tok", "corporate")).toBe("https://trust.example/decisions/tok")
    expect(withHostTheme("https://trust.example/decisions/tok")).toBe("https://trust.example/decisions/tok")
  })

  it("opens the embedded frame with the host page's mode, after its language", () => {
    document.body.innerHTML = '<div id="slot"></div>'
    createEmbed("https://trust.example", { sessionToken: "tok_1", container: "#slot", locale: "fr", theme: "dark" })
    expect(document.querySelector("iframe")?.getAttribute("src")).toBe("https://trust.example/accord/embed/tok_1?locale=fr&theme=dark")
  })

  it("builds a decision URL with the host page's mode", () => {
    const decisions = new Decisions({ api: {} as never, flowBaseUrl: "https://trust.example" })
    expect(decisions.url({ token: "tok_2" as never, mode: "embed", theme: "light" })).toBe("https://trust.example/decisions/tok_2/embed?theme=light")
    expect(decisions.url({ token: "tok_2" as never })).toBe("https://trust.example/decisions/tok_2")
  })

  it("sends the element's theme attribute only when it is light or dark", () => {
    const host = document.createElement(ELEMENT_NAME)
    host.setAttribute("flow-base-url", "https://trust.example")
    host.setAttribute("token", "tok_3")
    host.setAttribute("theme", "corporate")
    document.body.appendChild(host)
    expect(host.shadowRoot!.querySelector("iframe")!.src).not.toContain("theme=")

    host.setAttribute("theme", "dark")
    expect(host.shadowRoot!.querySelector("iframe")!.src).toContain("theme=dark")
  })
})
