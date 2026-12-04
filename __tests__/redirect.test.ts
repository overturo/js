import { describe, it, expect, beforeEach, afterEach } from "vitest"
import { performRedirect } from "../src/redirect"
import { readReturn } from "../src/decisions"
import { Overturo } from "../src/overturo"
import { OverturoValidationError } from "../src/errors"

describe("performRedirect", () => {
  let originalLocation: Location
  let mockHref: string

  beforeEach(() => {
    originalLocation = window.location
    mockHref = ""
    Object.defineProperty(window, "location", {
      value: {
        ...originalLocation,
        get href() {
          return mockHref
        },
        set href(value: string) {
          mockHref = value
        },
      },
      writable: true,
    })
  })

  afterEach(() => {
    Object.defineProperty(window, "location", {
      value: originalLocation,
      writable: true,
    })
  })

  it("sets window.location.href correctly", () => {
    performRedirect("https://example.com", {
      flowId: "flw_abc",
      redirectUri: "https://app.com/callback",
    })

    expect(mockHref).toContain("https://example.com/accord/flw_abc")
    expect(mockHref).toContain("redirect_uri=https%3A%2F%2Fapp.com%2Fcallback")
  })

  it("uses flowId in URL path", () => {
    performRedirect("https://example.com", {
      flowId: "flw_xyz_123",
      redirectUri: "https://app.com/cb",
    })

    expect(mockHref).toContain("/accord/flw_xyz_123")
  })

  it("encodes query params", () => {
    performRedirect("https://example.com", {
      flowId: "flw_abc",
      redirectUri: "https://app.com/callback?foo=bar",
    })

    expect(mockHref).toContain("redirect_uri=https%3A%2F%2Fapp.com%2Fcallback%3Ffoo%3Dbar")
  })

  it("includes optional params", () => {
    performRedirect("https://example.com", {
      flowId: "flw_abc",
      redirectUri: "https://app.com/callback",
      state: "csrf_123",
      nonce: "nonce_456",
      scope: "openid profile email",
    })

    expect(mockHref).toContain("state=csrf_123")
    expect(mockHref).toContain("nonce=nonce_456")
    expect(mockHref).toContain("scope=openid+profile+email")
  })

  it("throws on missing flowId", () => {
    expect(() =>
      performRedirect("https://example.com", {
        flowId: "",
        redirectUri: "https://app.com/cb",
      })
    ).toThrow(OverturoValidationError)
  })

  it("throws on missing redirectUri", () => {
    expect(() =>
      performRedirect("https://example.com", {
        flowId: "flw_abc",
        redirectUri: "",
      })
    ).toThrow(OverturoValidationError)
  })
})

// 234 D16 — every delivery says how it ended. A redirect has no page
// listening, so the address the person comes back to carries the outcome.
describe("readReturn", () => {
  it("reads a grant: the outcome, the exchange token and the host's own state", () => {
    expect(readReturn("?order=7&state=visit-42&outcome=granted&exchange_token=tok_1")).toEqual({
      kind: "consent",
      result: "granted",
      consentToken: "tok_1",
      purposesGranted: undefined,
      purposesDeclined: undefined,
      state: "visit-42",
    })
  })

  it("reads a decline: the outcome, the state and access_denied, with no token", () => {
    const back = readReturn("?state=visit-42&outcome=declined&error=access_denied")

    expect(back).toMatchObject({ kind: "consent", result: "declined", state: "visit-42", error: "access_denied" })
    expect(back?.consentToken).toBeUndefined()
  })

  it("reads a decline from an address that says only access_denied", () => {
    expect(readReturn("?error=access_denied")).toMatchObject({ kind: "consent", result: "declined", error: "access_denied" })
  })

  it("is null for an address that is not a return", () => {
    expect(readReturn("")).toBeNull()
    expect(readReturn("?order=7&state=mine")).toBeNull()
    expect(readReturn("?outcome=maybe")).toBeNull()
    expect(readReturn("?error=server_error")).toBeNull()
  })

  it("gives back a state exactly as the host wrote it", () => {
    expect(readReturn("?state=a+b%26c%3Dd&outcome=granted")?.state).toBe("a b&c=d")
    expect(readReturn("?outcome=granted")).not.toHaveProperty("state")
  })

  it("reads the current page's address when given none", () => {
    const original = window.location
    Object.defineProperty(window, "location", {
      value: { ...original, search: "?state=here&outcome=granted&exchange_token=tok_2" },
      writable: true,
    })
    try {
      expect(readReturn()).toMatchObject({ result: "granted", consentToken: "tok_2", state: "here" })
    } finally {
      Object.defineProperty(window, "location", { value: original, writable: true })
    }
  })

  it("is on the consent facade, where open() is", () => {
    const overturo = new Overturo({ publishableKey: "pk_test_123", baseUrl: "https://overturo.example" })

    expect(overturo.consent.readReturn("?state=s&outcome=granted&exchange_token=tok_3")).toMatchObject({
      result: "granted",
      consentToken: "tok_3",
      state: "s",
    })
    expect(overturo.consent.readReturn("?x=1")).toBeNull()
  })
})
