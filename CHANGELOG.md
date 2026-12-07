# Changelog

## [1.13.0] - 2026-12-06
### Added
- **A signature in a frame.** `overturo.signing.open({ signatureRef, mode: "embed", container })` opens a signer's signature in a frame, for a signer the organisation marked to sign in one. A frame on another site does not carry the signer's sign-in: there, the signer proves who they are from their digital identity wallet, and can sign or decline only when the name and the date of birth the wallet shows match the ones the organisation wrote. The frame offers integrity-proof signatures only, and the signer downloads their copy in it, so the frame stays after `onComplete`: remove it with the handle's `destroy()` when your page moves on. `onComplete` hears `signed` or `declined`; `onState` receives the frame's STATE. The interface refuses a frame for any other signer (`frame_not_offered`).
### Changed
- `signing.open` no longer refuses `mode: "embed"` before the call; it needs a `container` there. A capture is still refused before any call.
- The decision's read says how a signer was identified: `identified_by`, `signed_in` or `wallet_in_frame`.
- Bundle baseline: the core entry is about 31 KB gzipped (ESM 30.3 KB, CJS 30.8 KB).

## [1.12.1] - 2026-12-06
### Fixed
- The frames that `createEmbed` and `decisions.embed` make (the latter is what `consent.open({ mode: "embed" })` uses) have an accessible name, `title="Overturo decision form"`, as `<overturo-decision>`'s always had: a screen reader announced them as untitled. A host page may set its own, in its own language, on the frame the handle returns.

## [1.12.0] - 2026-12-06
### Added
- **A wallet proof is asked in the frame.** A consent flow that asks a proof from the person's wallet now walks in the frame (`mode: "embed"`, `decisions.embed`, `<overturo-decision>`) as in a window. While the frame shows the wallet step, `onState` receives `kind_payload.wallet_proof`: `open`, `in_progress` (a wallet has the request) or `complete`. Nothing else of the step is sent: a refusal or a failure looks like a person still on the step. The published STATE schema names the member as an optional closed enum.
- **The frame may use the browser's credential API.** Every decision frame now carries `allow="digital-credentials-get"`, the one Permissions-Policy feature it delegates; without it a frame on another site is refused the API.
### Changed
- The three decision frames carry one set of settings (`FRAME_SANDBOX`, `FRAME_ALLOW` in the source). `<overturo-decision>` no longer sets `allow="popups"`, which was never a Permissions-Policy feature; opening a window stays the sandbox's `allow-popups`. The sandbox is unchanged: a device trial on iPhone and Android phones (Safari and Chrome) found that each opens its wallet from the frame under it.
- Bundle baseline: the core entry is about 30 KB gzipped (ESM 30.0 KB, CJS 30.5 KB).

## [1.11.0] - 2026-12-05
### Added
- **A signature opens from your own page.** `overturo.signing.open({ signatureRef })` opens a signer's signature in a window, and `mode: "redirect"` (with `redirectUri` and your own `state`) by redirect. `signatureRef` is the signer's reference: the `id` of that signer among the agreement's `participants`, which your server reads with the agreement. In a window, `onComplete` hears `signed` or `declined` and the window closes; a window closed with nothing heard is `onCancel`. By redirect the signer comes back to the address your application registered, and `overturo.signing.readReturn()` (also exported as `readSignatureReturn`) reads the outcome and your `state` there. Check `state` before believing it.
- `SignatureReturn` and `SigningMode`, the types of what `signing.readReturn` gives and of the two ways.
### Fixed
- `signing.open` works. It has been in the SDK since 1.1.0, and the interface refused every call ("unknown kind"). The interface now opens a signature for the application's own agreements that have been sent for signature.
### Changed
- `signing.open` opens a window when no `mode` is given, and `container` is optional. **A signature is not offered in a frame:** `mode: "embed"` throws a validation error before any call. It never worked, and a signer must be signed in as the person the agreement names, which a frame on another site cannot count on.
- What a page hears of a signature is a hint for its screen: there is no token to exchange. Your server reads the decision (`GET /api/v1/decisions/{token}`), which now says `outcome`, `completed_at`, `assurance_level` and the signer's reference.
- Vendored corpus refreshed for the published interface description, which now names the signature kind, with a signature's opening and its read.
- Bundle baseline: the core entry is about 30 KB gzipped (ESM 29.6 KB, CJS 30.1 KB).

## [1.10.0] - 2026-12-03
### Added
- Every way of opening a consent now says how it ended. A consent opened with `mode: "redirect"` comes back to the address your application registered with the outcome on it, and `overturo.consent.readReturn()` (also exported as `readReturn`) reads it there: the result (`granted` or `declined`), the exchange token on a grant, and the `state` you passed to `open`, unchanged. It has the shape `onComplete` receives, so one handler serves a frame, a window and a redirect. It answers `null` on an address that is not a return.
- A flow with a step the frame cannot show (a proof from a wallet, a bank check) now completes in a window as well: `onComplete` and `onCancel` are called when the person finishes, and the window closes itself.
- `ConsentReturn`, the type of what `readReturn` gives.
### Fixed
- `decisions.exchange()` works. It sent the token as `exchange_token`, a name the interface did not read; the interface now reads it.
### Changed
- Vendored corpus refreshed for the published interface description, which now names the exchange's request.

## [1.9.0] - 2026-12-01
### Added
- `FlowDisclosures.walletProof` (`discover()`): what a flow asks a person to prove from their wallet before they reach the consent, as a `FlowDisclosureWalletProof`: `credentialTypes` (the type of credential) and `claimNames` (the claims asked from it, by name). Present only for a flow that asks for such a proof. A flow that does is walked on its hosted page, not in an embedded frame: send the person there with `decisions.url()` or a redirect.
### Changed
- Vendored corpus refreshed: the flow disclosures of a flow that asks for a wallet proof, and the recordings of the platform's later changes.

## [1.8.0] - 2026-11-22
### Added
- `brandButtonStyle(primaryColor, pageBackground = "#ffffff")`: how to draw a button of your own in an organisation's brand colour, by the rule Overturo's pages follow. It returns the fill, the label (white or near-black, whichever reads) and, when the colour is below 3:1 against your page's background, an edge in the label colour so the button stands out. It takes `#rrggbb` or `#rgb`, and returns `null` for anything else, including the `null` sent when an application has no brand colour. `BrandButtonStyle` is its type.
- The READY message's `branding.label_color` and `FlowDisclosures.application.labelColor` (`discover()`): the colour of text drawn on the brand colour. Organisations can now choose light brand colours (a yellow, a light green), which Overturo shows with an edge where the page needs one.

## [1.7.0] - 2026-11-21
### Added
- A decision can say the host page's mode: `theme: "light" | "dark"` on `createEmbed`, the popup options, `decisions.embed`, `decisions.popup` and `decisions.url()`, and the `<overturo-decision>` element's `theme` attribute (`?theme=` on the address). Only a flow set to follow the person's device uses it, to match the page around its frame; a flow set to light or dark keeps its own mode. Any other value is not sent (the element used to pass any value, which the server never read).

### Changed
- The preview's `theme` and `setTheme` take the preview's mode, `"light"` or `"dark"`; the five palette names no longer select a look (the preview shows the flow's own Appearance).

## [1.6.0] - 2026-11-21
### Added
- A decision opens in a language: `locale` on `createEmbed`, the popup options, `decisions.url()` and the `<overturo-decision>` element (a `locale` attribute). When none is given the host page's `<html lang>` is passed. It selects among the flow's languages: a flow is never shown in a language it lacks, and a language it lacks opens it by the person's browser languages, then the flow's own.
- `FlowDisclosures.languages` (`discover()`): the languages a flow can be shown in, each named in itself (`FlowDisclosureLanguage`).


## [1.5.2] - 2026-11-15
### Fixed
- The package loads where there is no DOM. `@overturo/js` and `@overturo/js/field` each define a custom element, and a class that extends `HTMLElement` is evaluated when its module loads, so importing either entry on a server or in a Node test threw `ReferenceError: HTMLElement is not defined` (the registry install walk's entry-import leg found it). The elements now extend `HTMLElement` only when the host has one and are not registered otherwise; the public surface is unchanged.

## [1.5.1] - 2026-10-26
### Changed
- The build runs under npm (`yarn.lock` removed); the public repository carries its own release workflow and publishes to npm with a trusted publisher. Vendored fixtures refreshed. No API change.

## [1.5.0] - 2026-10-15

### Added

- `overturo.forms.attach({ flowId, form, map, subjectField, … })` — form capture: the organisation keeps its own form, Overturo keeps the record. On submit the facade reads the mapped consent controls (what the person first saw counts, including a control ticked by script at load), posts the capture with the publishable key, places the capture token in a hidden input (`overturo_capture_token` by default) for your server to commit, and calls `onCaptured`. `wording` writes the published wording into your labels; `labels` digests the text the person read so the record says whether it matched. `buildCaptureBody` is exposed for integrators who post themselves. Returns a detach function.
- `@overturo/js/field` — a separately loaded entry registering `<overturo-consent-field>`: a form-associated, Overturo-rendered consent control (`flow`, `purposes`, `locale`, `theme`, `appearance` attributes; `field:ready`, `field:state`, `field:complete`, `field:error` events) that loads no font and fetches nothing of its own. Pass it as `field` to `forms.attach`; one field per flow per form. Its message schemas live under `schemas/field-v1/`.

### Changed

- Bundle baseline: the core entry is about 28 KB gzipped; the field entry about 9 KB gzipped. Vendored corpus refreshed to the shared corpus 1.0.5. Dev dependency: vitest 4.1.11.

## [1.4.0] - 2026-10-10

### Added

- `getMeetingParticipantStatus(meetingId, sessionToken)` and `withdrawMeetingConsent(meetingId, sessionToken)` — a participant's own view of one meeting (status, decisions per purpose, the meeting's window and platform) and their withdrawal, identified by their session token. Purpose names stay verbatim (they are data, not keys). Tests decode the recorded exchanges.

## [1.3.2] - 2026-10-09

### Changed

- Vendored discovery corpus refreshed to the shared corpus 1.0.3: the canonical flow's `care_reminders` purpose now runs on legitimate interest with the opt-out (right to object) mechanism, and its choices step is titled "Your Choices"; the discovery test follows. Tests only — the published package is unchanged.

## [1.3.1] - 2026-09-12

### Changed

- The README links the public documentation and the rendered API reference at overturo.com/developers; the vendored API response corpus is re-recorded against the published document, whose operations now list the SDKs that reach them (`x-overturo-sdks`).

## [1.3.0] - 2026-09-11

### Changed

- Source comments, tests and this changelog describe behaviour only; planning references were removed.
- The test suite is self-contained: the discovery fixture and the message-protocol fixtures it validates are vendored under `__tests__/fixtures/` (the shared copies are read when the package sits next to them).
- `endpoints.json` declares every endpoint this client calls, proven against the source by a self-test; tests stub recorded operations from the shared API response corpus (`__tests__/support/corpus.ts`, vendored under `__tests__/fixtures/api_responses`).
- Preview tokens are requested with the public `previewable_type` values `template` / `setup_session` (the documented enum).
- **Licence: Apache-2.0** (was MIT, a scaffold default). One outbound licence for every Overturo SDK — explicit patent grant, trademark exclusion, and contribution terms.
- Repository, homepage, and issue-tracker metadata point at the public source mirror under https://github.com/overturo; a LICENSE file now ships with the package.

## [1.2.0] - 2026-08-15


### Added — pre-flight disclosure discovery (`decisions.discover`)

- **`overturo.decisions.discover({ flowId, locale? })`** and the symmetric
  facade sugar **`overturo.consent.discover(...)`** — fetch what a consent flow
  would ask a person (purposes, fields, steps, the action label, expiry, and
  application branding) BEFORE any session exists, in public vocabulary and the
  requested locale. Publishable-key authenticated (already sent by the client);
  an unknown / foreign / non-consent flow answers a uniform 404
  (`OverturoApiError`).
- **`FlowDisclosures`** and its member types are exported. Decoded through the
  client's `toCamelCase` pass, so keys are camelCase (`primaryColor`,
  `dataLabels`, `completedBy`, `consentDurationDays`).
- Cross-language parity is gated by the shared corpus at
  `lib/sdk/shared/conformance/discovery/flow_disclosures.json`.

## [1.1.0] - 2026-06-26


### Added — the signing decision kind (`signature_request`)

- **`client.signing`** — a third facade alongside `consent` and `approvals`, for
  cross-border legal signing. `open({ signatureRef, container, mode, … })` across
  embed / popup / redirect, `url({ signatureRef, mode })`, and `deadline(token)` —
  the same shape as `client.approvals`.
- **`<overturo-decision token="…">` now reaches signing** with **no markup change** —
  the kind is inferred server-side from the session token (never declared on the
  element), exactly as for consent and approval.
- **Three completion outcomes:** `signed` / `declined` / `countered`. `expired` is a
  signing *state*, not a completion outcome. The discriminated `DecisionOutcome`
  gains a `kind: "signature_request"` arm.
- **Signature assurance** surfaces on signing decision state and completion
  (`integrity_proof` / `advanced` / `qualified`), fail-closed. No region/home-country
  field is exposed.
- postMessage v2: the signing envelopes validate against the
  `schemas/postmessage-v2/signature/*` schemas. **No new message type** — the seven
  v2 types are reused.

### Fixed

- **Decision outcomes now read the real wire fields.** `buildOutcome` mapped the
  COMPLETE payload from camelCase names (`result`, `consentToken`,
  `escalationToken`) that the Trust Surface frame never emits — it sends snake_case
  `outcome` + `exchange_token`. As a result `outcome.consentToken` /
  `outcome.escalationToken` were always `undefined` through the `consent` / `approvals`
  facades, and a `declined`/`denied` COMPLETE would have mapped to `granted`/`approved`.
  Outcomes now map from `outcome` and `exchange_token` (the latter is the token the
  host exchanges). Strictly additive — populates fields that were previously empty.

### Compatibility

- **Additive, no break.** `DecisionKind` widens to include `signature_request`;
  existing consent/approval consumers are unaffected. Minor version bump.

## [1.0.0] - 2026-06-09


### Breaking changes

- **`client.consent({...})` is gone.** Replace with `client.consent.open({...})`.
  v0 callers will hit `TypeError: client.consent is not a function`. The
  v1 facade preserves v0 callback names (`onComplete`, `onCancel`,
  `onError`, `onStep`). Pre-production-only break.
- `createSession()` server response shape moved from
  `{session_token, delivery_mode, embed_url}` to
  `{token, kind, mode, embed_url, expires_at}` per the server's
  `/api/v1/decisions` contract. The legacy `/api/v1/consent_sessions`
  endpoint is preserved as a server-side alias during the alias
  window.
- `dist/index.mjs` path corrected to `dist/index.js` (the actual tsup
  output). `package.json` `exports.import.default` updated.

### Added

- **`client.decisions.*`** — the universal kind-agnostic primitive.
  Six methods: `embed`, `popup`, `url`, `createSession`, `exchange`,
  `cancel`. Used directly by integrators who want both kinds without
  ergonomic shims, and by both facades below.
- **`client.approvals.*`** — new facade for the approval kind.
  Methods: `open({escalationId, container, …, onCounter})`,
  `url({escalationId, mode})`, `deadline(token)`. The `onCounter`
  callback fires on three-outcome counter-proposals.
- **`<overturo-decision token="ds_…" mode="embed">`** custom element.
  Auto-registers under the canonical name on bundle load (no-op +
  warning if already defined). Shadow DOM. Dispatches
  `decision:ready`, `decision:state`, `decision:complete`,
  `decision:cancel`, `decision:error`, `decision:deadline`
  CustomEvents. WCAG 2.1 AA baseline: `role=region`, `tabindex=0`,
  `aria-busy` lifecycle, `Esc` → cancel, assertive-live error region,
  CSP nonce propagation. Net-new — no `<overturoid-button>` ever
  shipped in v0.
- **`debug: true`** constructor option emits structured
  `console.debug` entries prefixed with `[overturo:sdk]`. Never logs
  tokens, publishable keys, or raw envelope payloads.
- **`Overturo#destroy()`** tears down every live embed iframe and
  popup created by the client.
- TypeScript types: `DecisionKind`, `DecisionMode`, `DecisionToken`
  (branded), `DecisionOutcome` (kind-discriminated), `DecisionsCreateSessionInput`,
  `DecisionsExchangeInput`, `DecisionExchange`, `DecisionsNamespace`,
  `ConsentOpenOptions`, `ApprovalsOpenOptions`, plus `ConsentNamespace`
  and `ApprovalsNamespace` for facade-side typing. All shipped in both
  `.d.ts` and `.d.cts`.
- Bundle size budget: 25 KB minified+gzipped. Current: ESM 21.6 KB,
  CJS 22.1 KB. Methodology in `scripts/measure-bundle.mjs`. Measure with `yarn size`.
- Package keywords: `approval`, `decisions`, `agent`, `trust-surface`
  in addition to the existing `consent`, `privacy`, `sdk`, `overturo`.

### Changed

- `package.json` `sideEffects` allowlist now declares
  `["./dist/index.js", "./dist/index.cjs", "./dist/elements/**"]` so
  the custom-element auto-registration side effect survives tree-shaking.
- The Overturo class constructor accepts a new optional `debug: boolean`.

### Preserved unchanged (out of v1 scope)

- All AccordSetup methods: `createSetupEmbed`, `createSetupPopup`,
  `setupRedirect`, `previewTemplate`, `previewSetup`. AccordSetup stays at v1 of its own
  surface, with `overturoid:*` postMessage namespace unchanged.
- `flowBaseUrl` constructor option vs `baseUrl` API host separation.
- Origin validation behaviour (blank origin blocks send).
- Dual ESM + CJS output. IIFE bundle at `dist/overturo.global.js`.

### Migration

| v0 call | v1 replacement |
|---|---|
| `client.consent({flowId, onComplete, …})` | `client.consent.open({flowId, onComplete, …})` |
| `client.embed({sessionToken, …})` | `client.decisions.embed({token, …})` or use the element |
| `client.popup({sessionToken, …})` | `client.decisions.popup({token, …})` |
| `client.redirect({flowId, redirectUri})` | `client.decisions.url({token, mode: "redirect"})` + integrator navigates |
| `client.exchange({sessionToken, consentToken})` | `client.decisions.exchange({token, exchangeToken})` |
| (none) | `client.approvals.open({escalationId, …, onCounter})` for OAP approvals |
| (none) | `<overturo-decision token="…">` declarative usage |

Full migration guide ships on the developer portal.

## [0.1.0] - 2026-03-11

### Added
- `embed()` function for iframe-based consent flows
- `sandbox` attribute on generated iframes (`allow-scripts allow-forms allow-same-origin allow-popups`)
- Protocol versioning (`version: 1`) on all postMessage messages
- `overturoid:ready`, `overturoid:resize`, `overturoid:complete`, `overturoid:declined`, `overturoid:error` event types
- TypeScript type definitions
- Configurable embed options (width, height, origin)
