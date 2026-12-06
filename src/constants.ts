/**
 * Current protocol version for postMessage communication.
 *
 * Parity invariant: this constant MUST match the `PROTOCOL_VERSION` declared
 * by the decision page's frame messaging.
 * Enforced by `spec/lib/protocol_version_parity_spec.rb`.
 */
export const PROTOCOL_VERSION = 2

/**
 * postMessage event types — protocol v2 (`overturo:*` namespace, kind-aware).
 *
 * Seven closed-enum types. Adding a type is a protocol version change.
 * Pinned decisions.
 */
export const MESSAGE_TYPES_V2 = {
  READY: "overturo:ready",
  STATE: "overturo:state",
  COMPLETE: "overturo:complete",
  CANCEL: "overturo:cancel",
  ERROR: "overturo:error",
  RESIZE: "overturo:resize",
  DEADLINE: "overturo:deadline",
} as const

export type MessageTypeV2 = (typeof MESSAGE_TYPES_V2)[keyof typeof MESSAGE_TYPES_V2]

/**
 * The decision frame's settings, the same on its three makers (the embed
 * call, `decisions.embed`, `<overturo-decision>`).
 *
 * The sandbox is unchanged since 1.0: the device trial of 2026-12-06 (spec
 * 234 D17) found that every phone tried opens its wallet from the frame
 * under it, the frame's wallet link opening a new window (`allow-popups`).
 * No token was needed beyond these.
 *
 * `allow` delegates the browser's credential API (the Digital Credentials
 * API) to the frame: without it a frame on another site is refused the API
 * (Chrome and Safari both), with it Chrome on Android reached a wallet from
 * the frame. It is the frame's only Permissions-Policy feature.
 */
export const FRAME_SANDBOX = "allow-scripts allow-forms allow-same-origin allow-popups"
export const FRAME_ALLOW = "digital-credentials-get"

/**
 * The frame's accessible name (WCAG 2.1, 4.1.2): what a screen reader
 * announces for it. The three makers give the same one; a host page may set
 * its own, in its own language, on the frame the handle returns.
 */
export const FRAME_TITLE = "Overturo decision form"

/** Default iframe styles for embed mode. */
export const EMBED_DEFAULTS = {
  width: "100%",
  minHeight: "400px",
  maxHeight: "none",
  border: "none",
  borderRadius: "0",
  background: "transparent",
} as const

/** Allowed style keys for embed iframe (whitelist). */
export const EMBED_STYLE_KEYS = Object.keys(EMBED_DEFAULTS) as ReadonlyArray<keyof typeof EMBED_DEFAULTS>

/** Default popup window dimensions. */
export const POPUP_DEFAULTS = {
  width: 500,
  height: 700,
} as const

/** postMessage event types for AccordSetup bridge controller. */
export const SETUP_MESSAGE_TYPES = {
  READY: "overturoid:ready",
  RESIZE: "overturoid:resize",
  STEP: "overturoid:setup:step",
  CREATED: "overturoid:setup:created",
  CANCEL: "overturoid:cancel",
  ERROR: "overturoid:error",
  PING: "overturoid:ping",
  HEARTBEAT: "overturoid:heartbeat",
} as const

/** Default popup dimensions for AccordSetup. */
export const SETUP_POPUP_DEFAULTS = {
  width: 600,
  height: 800,
} as const

/** API path for consent sessions. */
export const API_PATH = "/api/v1/consent_sessions"

/**
 * kind-agnostic decisions API path . The v0
 * `/api/v1/consent_sessions` path is preserved as a server-side alias
 * during the alias window; the SDK calls the canonical
 * `/api/v1/decisions` path from `decisions.createSession`.
 */
export const DECISIONS_API_PATH = "/api/v1/decisions"

/**
 * Decisions flow path on the trust host: `${flowBaseUrl}/decisions/:token`
 * for popup/redirect, `${flowBaseUrl}/decisions/:token/embed` for embed.
 */
export const DECISIONS_FLOW_PATH = "/decisions"

/** The participant's own meeting pair (status / withdrawal) — publishable key + session token. */
export const MEETING_CONSENTS_API_PATH = "/api/v1/meeting_consents"

/** API path for accord setup sessions. */
export const SETUP_API_PATH = "/api/v1/accord_setup_sessions"

/**
 * API path for preview tokens — top-level, not nested under consent_sessions.
 * Used by previewTemplate (a flow template) and previewSetup (a setup session).
 * The route is declared in `config/routes/api_core.rb` as
 * POST only.
 */
export const PREVIEW_TOKENS_PATH = "/api/v1/preview_tokens"

/** Default base URL. */
export const DEFAULT_BASE_URL = "https://overturo.com"

/** The v2 family's type prefix; an envelope of another family on the same page is not ours to validate. */
export const MESSAGE_PREFIX_V2 = "overturo:"

/** True for a message whose `type` names another protocol family (dropped silently, never a protocol violation). */
export function isForeignEnvelope(data: unknown): boolean {
  const type = (data as { type?: unknown } | null)?.type
  return typeof type === "string" && !type.startsWith(MESSAGE_PREFIX_V2)
}

/** Default request timeout in milliseconds (30 seconds). */
export const DEFAULT_TIMEOUT = 30_000

/** 202 — the embedded consent field element (registered by the separate `@overturo/js/field` entry). */
export const CONSENT_FIELD_ELEMENT_NAME = "overturo-consent-field"
