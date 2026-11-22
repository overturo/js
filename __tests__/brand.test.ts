// brandButtonStyle follows the rule Overturo's own pages follow, held to the
// shared case list (vendored into __tests__/fixtures/brand_colors) that the
// server and the workspace hint are held to as well.

import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { brandButtonStyle } from "../src"

interface Case {
  hex: string
  note: string
  label: string
  refused: boolean
  stands_out: { light: boolean; dark: boolean }
}

const rule = JSON.parse(readFileSync(join(__dirname, "fixtures/brand_colors/cases.json"), "utf8")) as {
  surfaces: { light: string; dark: string }
  cases: Case[]
}

describe("brandButtonStyle", () => {
  it("gives the shared case list's label and edge on both pages", () => {
    for (const row of rule.cases) {
      for (const mode of ["light", "dark"] as const) {
        const style = brandButtonStyle(row.hex, rule.surfaces[mode])
        expect(style, row.hex).not.toBeNull()
        expect(style!.background, row.hex).toBe(row.hex)
        expect(style!.color, row.hex).toBe(row.label)
        expect(style!.borderColor, `${row.hex} on ${mode}`).toBe(row.stands_out[mode] ? null : row.label)
      }
    }
  })

  it("judges against the host's own background, white by default", () => {
    expect(brandButtonStyle("#facc15")).toEqual({ background: "#facc15", color: "#111827", borderColor: "#111827" })
    // a dark host page: yellow stands out on its own
    expect(brandButtonStyle("#facc15", "#000000")!.borderColor).toBeNull()
    // a host page in a colour close to the brand's: the edge appears
    expect(brandButtonStyle("#16a34a", "#22c55e")!.borderColor).toBe("#111827")
  })

  it("normalises the case and the short form of a colour", () => {
    expect(brandButtonStyle("#FACC15", "#FFFFFF")).toEqual({ background: "#facc15", color: "#111827", borderColor: "#111827" })
    // a host's background is often written short
    expect(brandButtonStyle("#facc15", "#fff")).toEqual({ background: "#facc15", color: "#111827", borderColor: "#111827" })
    expect(brandButtonStyle("#fff", "#000")).toEqual({ background: "#ffffff", color: "#111827", borderColor: null })
  })

  // READY and discover() send null when the application has no brand colour.
  it("returns null when there is no colour, so the result is checked once", () => {
    expect(brandButtonStyle(null)).toBeNull()
    expect(brandButtonStyle(undefined)).toBeNull()
  })

  it("returns null for anything that is not a hex colour", () => {
    expect(brandButtonStyle("teal")).toBeNull()
    expect(brandButtonStyle("#facc1")).toBeNull()
    expect(brandButtonStyle("#facc15", "white")).toBeNull()
    expect(brandButtonStyle("#facc15", null as unknown as string)).toBeNull()
  })
})
