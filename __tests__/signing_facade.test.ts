// The signing facade: a signature opened from an organisation's own page, by
// its signer's reference, in a window or by redirect (234 D27).
//
// The interface's answers are the recorded ones (the corpus), where a
// hand-written answer stood until 1.11.0: it described a frame the interface
// did not offer for a signature until 1.13.0 (234 D30), and then only for a
// signer marked to sign in one.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Overturo, readSignatureReturn } from "../src"
import type { DecisionToken } from "../src/types"
import { corpusBody, corpusExchange, corpusResponse } from "./support/corpus"

const FLOW = "https://flow.test.local"
const REFERENCE = "aparticipant_eu_abc"
const TOKEN = corpusBody<{ decision: { session_token: string } }>("Decisions_create", "signature").decision
  .session_token

let fetchMock: ReturnType<typeof vi.fn>
let opened: { closed: boolean; close: ReturnType<typeof vi.fn> }
let openSpy: ReturnType<typeof vi.fn>

function client(): Overturo {
  return new Overturo({ publishableKey: "pk_test_x", baseUrl: "https://api.test.local", flowBaseUrl: FLOW })
}

function posted(): Record<string, unknown> {
  const [, init] = fetchMock.mock.calls.find(([url]) => String(url).endsWith("/api/v1/decisions")) as [
    unknown,
    RequestInit,
  ]
  return JSON.parse(String(init.body))
}

function tell(type: string, payload: Record<string, unknown>, origin = FLOW): void {
  window.dispatchEvent(
    new MessageEvent("message", {
      origin,
      data: {
        type,
        kind: "signature_request",
        version: 2,
        ts: "2026-12-05T12:00:00.000Z",
        message_id: "00000000-0000-4000-8000-000000000001",
        payload,
      },
    })
  )
}

beforeEach(() => {
  fetchMock = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    const address = String(url)
    if (address.endsWith("/api/v1/decisions") && init?.method === "POST")
      return corpusResponse("Decisions_create", "signature")
    if (/\/api\/v1\/decisions\/[^/]+$/.test(address)) {
      return new Response(JSON.stringify({ deadline_at: new Date(Date.now() + 60_000).toISOString() }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    }
    return new Response("{}", { status: 200 })
  })
  globalThis.fetch = fetchMock as unknown as typeof fetch
  opened = { closed: false, close: vi.fn() }
  openSpy = vi.fn().mockReturnValue(opened)
  vi.stubGlobal("open", openSpy)
})

afterEach(() => {
  document.body.innerHTML = ""
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe("signing facade", () => {
  it("open() rejects an empty signatureRef", async () => {
    await expect(client().signing.open({ signatureRef: "" })).rejects.toThrow(/signatureRef is required/)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("the recorded opening is the one the published interface answers", () => {
    const exchange = corpusExchange("Decisions_create", "signature")

    expect(exchange.request.body).toMatchObject({ kind: "signature_request", delivery_mode: "redirect" })
    expect(exchange.response.status).toBe(201)
    expect(exchange.response.body).toMatchObject({ decision: { kind: "signature_request", embed_url: null } })
  })

  describe("in a window (the default)", () => {
    it("asks the interface for a signature in a window, told at this page's origin, and needs no container", async () => {
      const handle = await client().signing.open({ signatureRef: REFERENCE })

      expect(posted()).toMatchObject({
        kind: "signature_request",
        subject_ref: REFERENCE,
        delivery_mode: "popup",
        embed_origin: window.location.origin,
      })
      expect(handle.mode).toBe("popup")
      expect(handle.token).toBe(TOKEN)
      expect(openSpy).toHaveBeenCalledTimes(1)
      expect(String(openSpy.mock.calls[0][0])).toBe(`${FLOW}/decisions/${TOKEN}`)
      expect(document.querySelector("iframe")).toBeNull()
      await handle.destroy()
    })

    it("hears signed, with its assurance, and the window closes", async () => {
      const onComplete = vi.fn()
      const onCancel = vi.fn()
      await client().signing.open({ signatureRef: REFERENCE, onComplete, onCancel })

      tell("overturo:complete", {
        outcome: "signed",
        assurance_level: "integrity_proof",
        completed_at: "2026-12-05T12:00:30.000Z",
      })

      expect(onComplete).toHaveBeenCalledTimes(1)
      expect(onComplete).toHaveBeenCalledWith({
        kind: "signature_request",
        result: "signed",
        assuranceLevel: "integrity_proof",
        completedAt: "2026-12-05T12:00:30.000Z",
      })
      expect(opened.close).toHaveBeenCalled()
      expect(onCancel).not.toHaveBeenCalled()
    })

    it("hears declined", async () => {
      const onComplete = vi.fn()
      await client().signing.open({ signatureRef: REFERENCE, onComplete })

      tell("overturo:complete", {
        outcome: "declined",
        assurance_level: null,
        completed_at: "2026-12-05T12:00:30.000Z",
      })

      expect(onComplete).toHaveBeenCalledWith(
        expect.objectContaining({ kind: "signature_request", result: "declined" })
      )
    })

    it("believes no message from another origin", async () => {
      const onComplete = vi.fn()
      await client().signing.open({ signatureRef: REFERENCE, onComplete })

      tell(
        "overturo:complete",
        { outcome: "signed", completed_at: "2026-12-05T12:00:30.000Z" },
        "https://elsewhere.example.com"
      )

      expect(onComplete).not.toHaveBeenCalled()
      expect(opened.close).not.toHaveBeenCalled()
    })

    it("reads a window closed with nothing heard as a cancel", async () => {
      vi.useFakeTimers()
      try {
        const onComplete = vi.fn()
        const onCancel = vi.fn()
        await client().signing.open({ signatureRef: REFERENCE, onComplete, onCancel })

        opened.closed = true
        vi.advanceTimersByTime(1_000)

        expect(onCancel).toHaveBeenCalledTimes(1)
        expect(onComplete).not.toHaveBeenCalled()
      } finally {
        vi.useRealTimers()
      }
    })
  })

  describe("by redirect", () => {
    let went: string | null

    beforeEach(() => {
      went = null
      vi.stubGlobal("location", {
        origin: "https://portal.example.com",
        search: "",
        get href() {
          return "https://portal.example.com/tenancy"
        },
        set href(address: string) {
          went = address
        },
      })
    })

    it("asks for a redirect with the return address and the state, and goes to the decision's own address", async () => {
      const handle = await client().signing.open({
        signatureRef: REFERENCE,
        mode: "redirect",
        redirectUri: "https://portal.example.com/signed",
        state: "st-41",
      })

      expect(posted()).toMatchObject({
        kind: "signature_request",
        subject_ref: REFERENCE,
        delivery_mode: "redirect",
        redirect_uri: "https://portal.example.com/signed",
        state: "st-41",
      })
      expect(handle.mode).toBe("redirect")
      expect(went).toBe(`${FLOW}/decisions/${TOKEN}`)
      expect(openSpy).not.toHaveBeenCalled()
    })

    it("is refused before any call without a return address: there would be nowhere to come back to", async () => {
      await expect(client().signing.open({ signatureRef: REFERENCE, mode: "redirect" })).rejects.toThrow(
        /redirectUri is required/
      )
      expect(fetchMock).not.toHaveBeenCalled()
      expect(went).toBeNull()
    })
  })

  // 1.13.0 (234 D30) — a frame, for a signer the organisation marked to
  // sign in one: the proof from their wallet stands for the sign-in there.
  // The interface refuses it for any other signer (frame_not_offered).
  describe("in a frame", () => {
    it("asks the interface for a frame told at this page's origin, and mounts it with the decision frame's settings", async () => {
      const container = document.createElement("div")
      document.body.appendChild(container)

      const handle = await client().signing.open({ signatureRef: REFERENCE, container, mode: "embed" })

      expect(posted()).toMatchObject({
        kind: "signature_request",
        subject_ref: REFERENCE,
        delivery_mode: "embed",
        embed_origin: window.location.origin,
      })
      expect(handle.mode).toBe("embed")
      const frame = container.querySelector("iframe") as HTMLIFrameElement
      expect(frame).not.toBeNull()
      expect(frame.src).toBe(`${FLOW}/decisions/${encodeURIComponent(TOKEN)}/embed`)
      expect(frame.getAttribute("sandbox")).toBe("allow-scripts allow-forms allow-same-origin allow-popups")
      expect(frame.getAttribute("allow")).toBe("digital-credentials-get")
      expect(frame.title).not.toBe("")
      expect(openSpy).not.toHaveBeenCalled()
      await handle.destroy()
    })

    it("hears signed from the frame", async () => {
      const container = document.createElement("div")
      document.body.appendChild(container)
      const onComplete = vi.fn()
      await client().signing.open({ signatureRef: REFERENCE, container, mode: "embed", onComplete })

      tell("overturo:complete", {
        outcome: "signed",
        assurance_level: "integrity_proof",
        completed_at: "2026-12-06T12:00:30.000Z",
      })

      expect(onComplete).toHaveBeenCalledWith({
        kind: "signature_request",
        result: "signed",
        assuranceLevel: "integrity_proof",
        completedAt: "2026-12-06T12:00:30.000Z",
      })
      // The frame's last page is where the signer downloads their copy: it
      // stays until the page removes it.
      expect(container.querySelector("iframe")).not.toBeNull()
    })

    it("needs a container, before any call", async () => {
      await expect(client().signing.open({ signatureRef: REFERENCE, mode: "embed" })).rejects.toThrow(
        /container is required/
      )
      expect(fetchMock).not.toHaveBeenCalled()
    })

    it("refuses a capture", async () => {
      await expect(client().signing.open({ signatureRef: REFERENCE, mode: "capture" })).rejects.toThrow(
        /popup.*redirect.*embed/
      )
      expect(fetchMock).not.toHaveBeenCalled()
    })
  })

  describe("readReturn()", () => {
    it("reads signed and declined, with the page's state unchanged", () => {
      expect(client().signing.readReturn("?tab=lease&state=st-41&outcome=signed")).toEqual({
        kind: "signature_request",
        result: "signed",
        assuranceLevel: undefined,
        completedAt: undefined,
        state: "st-41",
      })
      expect(readSignatureReturn("?outcome=declined")).toMatchObject({ kind: "signature_request", result: "declined" })
      expect(readSignatureReturn("?outcome=declined")).not.toHaveProperty("state")
    })

    it("answers nothing for an address that is not a signature's return", () => {
      for (const search of [
        "",
        "?state=st-41",
        "?outcome=granted&exchange_token=ctx",
        "?outcome=countered",
        "?outcome=SIGNED",
      ]) {
        expect(readSignatureReturn(search), search).toBeNull()
      }
    })

    it("answers nothing for a consent's decline, which carries its standard error", () => {
      expect(readSignatureReturn("?state=st-41&outcome=declined&error=access_denied")).toBeNull()
    })

    it("leaves a consent's return to the consent's own reader", () => {
      expect(client().consent.readReturn("?state=st-41&outcome=signed")).toBeNull()
    })
  })

  it("url() forwards to decisions.url", () => {
    expect(client().signing.url({ signatureRef: TOKEN })).toBe(`${FLOW}/decisions/${TOKEN}`)
  })

  it("deadline() returns {remainingMs, deadlineAt}", async () => {
    const result = await client().signing.deadline(TOKEN as DecisionToken)
    expect(result.deadlineAt).toBeTypeOf("string")
    expect(result.remainingMs).toBeGreaterThan(0)
    expect(result.remainingMs).toBeLessThanOrEqual(60_000)
  })

  it("deadline() rejects an empty token", async () => {
    await expect(client().signing.deadline("" as DecisionToken)).rejects.toThrow(/token is required/)
  })
})
