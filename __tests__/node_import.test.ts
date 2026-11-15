// @vitest-environment node
//
// The package entries load where there is no DOM: a server render, a Node
// test, the entry imported on a server. Each defines a custom element, and a
// class that extends HTMLElement is evaluated when its module loads, so this
// used to throw `ReferenceError: HTMLElement is not defined` (1.5.1, found by
// the registry install walk). Under the Node environment there is no
// HTMLElement and no customElements, so the import must succeed and register
// nothing.
import { describe, it, expect } from "vitest"

describe("importing the entries without a DOM", () => {
  it("has no DOM to begin with", () => {
    expect(typeof HTMLElement).toBe("undefined")
    expect(typeof customElements).toBe("undefined")
  })

  it("loads the main entry and exposes the facade and the element class", async () => {
    const mod = await import("../src/index")
    expect(typeof mod.Overturo).toBe("function")
    expect(typeof mod.DecisionElement).toBe("function")
    expect(mod.ELEMENT_NAME).toBe("overturo-decision")
  })

  it("loads the field entry and exposes the element class", async () => {
    const mod = await import("../src/field/index")
    expect(typeof mod.ConsentFieldElement).toBe("function")
  })
})
