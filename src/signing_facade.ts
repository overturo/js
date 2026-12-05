// `signing` facade: a signature opened from an organisation's own page, by
// its signer's reference, in a window or by redirect (234 D27).
//
// The call has been here since 1.1.0 and did not work until 1.11.0: the
// interface refused the kind. It never offered what a signature cannot have:
// a frame. A signer must be signed in as the person the agreement names, and
// a frame on another site cannot count on that; asked for one, `open` says so
// before any call.
//
// What a page hears (a window's message, a redirect's return) is a hint for
// its screen. The organisation's server reads the decision itself.
//

import type { ApiClient } from "./api"
import { DECISIONS_API_PATH } from "./constants"
import { readSignatureReturn, type Decisions } from "./decisions"
import { OverturoValidationError } from "./errors"
import type {
  DecisionMode,
  DecisionToken,
  DecisionsHandle,
  SignatureReturn,
  SigningNamespace,
  SigningOpenOptions,
} from "./types"

export class SigningFacade implements SigningNamespace {
  readonly #decisions: Decisions
  readonly #api: ApiClient

  constructor(decisions: Decisions, api: ApiClient) {
    this.#decisions = decisions
    this.#api = api
  }

  async open(opts: SigningOpenOptions): Promise<DecisionsHandle> {
    if (!opts.signatureRef) {
      throw new OverturoValidationError("signatureRef is required")
    }
    const mode = opts.mode ?? "popup"
    if (mode !== "popup" && mode !== "redirect") {
      throw new OverturoValidationError('mode must be "popup" or "redirect": a signature is not offered in a frame')
    }
    if (mode === "redirect" && !opts.redirectUri) {
      throw new OverturoValidationError('redirectUri is required for mode "redirect"')
    }
    const session = await this.#decisions.createSession({
      kind: "signature_request",
      subjectRef: opts.signatureRef,
      mode,
      embedOrigin: opts.embedOrigin,
      state: opts.state,
      redirectUri: opts.redirectUri,
    })
    if (mode === "redirect") {
      const url = this.#decisions.url({ token: session.token, mode: "redirect" })
      window.location.href = url
      return {
        token: session.token,
        mode: "redirect",
        destroy: async () => {},
      }
    }
    return this.#decisions.popup({
      token: session.token,
      onComplete: (outcome) => {
        if (outcome.kind === "signature_request") opts.onComplete?.(outcome)
      },
      onCancel: opts.onCancel,
      onError: opts.onError,
    })
  }

  /**
   * Reads the address a signature made by redirect came back on: the outcome
   * and the `state` this page gave. Null when the address is not a
   * signature's return. Check `state` before believing it.
   */
  readReturn(search?: string): SignatureReturn | null {
    return readSignatureReturn(search)
  }

  url(opts: { signatureRef: string; mode?: DecisionMode }): string {
    return this.#decisions.url({
      token: opts.signatureRef as unknown as DecisionToken,
      mode: opts.mode,
    })
  }

  /**
   * Polls `${decisions_api}/:token` for deadline metadata. Returns the
   * computed remainingMs alongside the absolute deadlineAt for clock-
   * skew tolerance in consumers.
   */
  async deadline(token: DecisionToken): Promise<{ remainingMs: number; deadlineAt: string }> {
    if (!token) {
      throw new OverturoValidationError("token is required for deadline")
    }
    const status = await this.#api.get<{ deadlineAt: string }>(`${DECISIONS_API_PATH}/${token}`)
    return {
      remainingMs: Math.max(0, new Date(status.deadlineAt).getTime() - Date.now()),
      deadlineAt: status.deadlineAt,
    }
  }
}
