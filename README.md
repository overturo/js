> **Release mirror.** This repository is a read-only snapshot of
> `@overturo/js` 1.13.0, published from Overturo's main
> development repository. Issues and pull requests are welcome here; accepted
> changes are ported upstream and appear in the next release snapshot.
> Security reports: see [SECURITY.md](./SECURITY.md).

# @overturo/js

**Documentation:** <https://overturo.com/developers/sdks> · **API reference:** <https://overturo.com/developers/openapi>

JavaScript SDK for integrating Overturo consent flows into your application. TypeScript-first, zero runtime dependencies.

## Installation

```bash
npm install @overturo/js
```

Or via CDN:

```html
<script src="https://unpkg.com/@overturo/js/dist/overturo.global.js"></script>
```

## Quick Start

### Embed a consent flow

```typescript
import { Overturo } from "@overturo/js";

const overturo = new Overturo({ publishableKey: "pk_live_..." });

const flow = await overturo.consent({
  flowId: "flw_...",
  container: "#consent-container",
  scope: "openid profile email",
  onComplete: (result) => {
    console.log("Consent token:", result.consentToken);
    // Send consentToken to your server for exchange
  },
  onCancel: () => {
    console.log("User cancelled");
  },
  onError: (error) => {
    console.error("Error:", error);
  },
});

// Clean up when done
flow.destroy();
```

### Open a signature from your page

Your own site knows its signer: a tenant in their space, an employee in a portal. It can
send them to sign an agreement your organisation has sent for signature, and learn how it
ended. A signature opens **in a window** or **by redirect**, where the signer signs in to
Overturo as the person the agreement names. It opens **in a frame** only for a signer your
organisation marked to sign in one (see below).

**The signer's reference.** Your server reads the agreement (`GET /api/v1/agreements/{id}`)
and finds the signer among its `participants`: that entry's `id` is the reference, in the
form `aparticipant_…`. Hand it to your page for the person you know. It is a pointer to a
place in an agreement and opens nothing by itself.

```typescript
const overturo = new Overturo({ publishableKey: "pk_live_..." });

// In a window (the default)
await overturo.signing.open({
  signatureRef, // from your server
  onComplete: (outcome) => {
    // outcome.result: "signed" | "declined"
    // outcome.assuranceLevel: the level recorded (or null)
    show(outcome.result);
  },
  onCancel: () => show("closed before deciding"),
  onError: (error) => console.error(error),
});

// By redirect
await overturo.signing.open({
  signatureRef,
  mode: "redirect",
  redirectUri: "https://yoursite.com/signed", // an address your application registered
  state, // a value of yours, returned unchanged
});

// Back on https://yoursite.com/signed
const back = overturo.signing.readReturn();
if (back && back.state === state) show(back.result);

// In a frame, for a signer marked to sign in one
await overturo.signing.open({
  signatureRef,
  mode: "embed",
  container: "#signature",
  onComplete: (outcome) => show(outcome.result),
});
```

**In a frame.** A frame on another site does not carry the signer's sign-in. When your
organisation writes the signer's name and date of birth and marks them to sign in a frame,
the signer proves who they are from their digital identity wallet inside the frame. They
can sign or decline only when the name and the date of birth the wallet shows match the
ones you wrote; a proof that does not match signs nothing. The frame offers integrity-proof
signatures only, and the signer downloads their copy there: the frame stays after
`onComplete` so they can, and your page removes it with the handle's `destroy()` when it
moves on. The decision's read says how
the signer was identified (`identified_by`: `signed_in` or `wallet_in_frame`). Any other
signer is refused a frame (`frame_not_offered`).

- **Check `state` first.** `back.state` is the value you passed to `open()`, unchanged.
- **What your page hears is a hint for its screen.** There is no token to exchange. Your
  server reads the decision with its own credential, `GET /api/v1/decisions/{token}`:
  `outcome` (`signed` or `declined`), `completed_at`, `assurance_level` and the signer's
  reference.
- **After signing, the signer is back on your page.** Their copy of the agreement is in
  their Overturo account; say so on your page.
- **Refusals** come back as errors with a code: the agreement is not out for signature
  (`signature_not_requested`), the signer has already decided (`signature_already_decided`,
  with how), the return address is not one your application registered
  (`return_address_not_registered`), the signer is not marked to sign in a frame
  (`frame_not_offered`).

### CDN / Script tag

```html
<div id="consent-container"></div>
<script src="https://unpkg.com/@overturo/js/dist/overturo.global.js"></script>
<script>
  const overturo = new Overturo({ publishableKey: "pk_live_..." });

  overturo.consent({
    flowId: "flw_...",
    container: "#consent-container",
    onComplete: function (result) {
      console.log("Consent token:", result.consentToken);
    },
  });
</script>
```

## API Reference

### `new Overturo(options)`

Creates a new client instance.

| Option           | Type     | Required | Description                                       |
| ---------------- | -------- | -------- | ------------------------------------------------- |
| `publishableKey` | `string` | Yes      | Your publishable key (`pk_live_...` or `pk_test_...`) |
| `apiKey`         | `string` | No       | API key for server-side operations (`sk_live_...`)    |
| `baseUrl`        | `string` | No       | API base URL (defaults to `https://overturo.com`) |

### `overturo.consent(options): Promise<EmbedHandle>`

High-level method that creates a session and embeds the consent flow in one call.

| Option       | Type                            | Required | Description                                |
| ------------ | ------------------------------- | -------- | ------------------------------------------ |
| `flowId`     | `string`                        | Yes      | Flow ID (`flw_...`)                        |
| `container`  | `string \| HTMLElement`         | Yes      | CSS selector or DOM element                |
| `scope`      | `string`                        | No       | Requested OAuth scopes (space-separated)   |
| `state`      | `string`                        | No       | CSRF protection token                      |
| `nonce`      | `string`                        | No       | ID token replay protection                 |
| `skipSteps`  | `string[]`                      | No       | Steps to skip                              |
| `style`      | `EmbedStyle`                    | No       | Iframe style overrides                     |
| `loading`    | `string \| HTMLElement`         | No       | Loading placeholder                        |
| `onComplete` | `(result: ConsentResult) => void` | No     | Called when user completes consent          |
| `onCancel`   | `() => void`                    | No       | Called when user cancels                    |
| `onError`    | `(error: string) => void`       | No       | Called on error                             |
| `onStep`     | `(step: string) => void`        | No       | Called on step navigation                   |
| `onResize`   | `(height: number) => void`      | No       | Called on iframe resize                     |
| `onReady`    | `() => void`                    | No       | Called when iframe is ready                 |

Returns an `EmbedHandle` with `{ iframe, destroy() }`.

### `overturo.createSession(params): Promise<Session>`

Creates a consent session manually.

```typescript
const session = await overturo.createSession({
  flowId: "flw_...",
  deliveryMode: "embed", // "embed" | "popup" | "redirect"
  scope: "openid profile",
});
```

### `overturo.getSession(sessionToken): Promise<SessionStatus>`

Retrieves the status of an existing session.

```typescript
const status = await overturo.getSession("ses_...");
console.log(status.status, status.currentStep);
```

### `overturo.embed(options): EmbedHandle`

Embeds a consent flow using an existing session token.

```typescript
const widget = overturo.embed({
  sessionToken: "ses_...",
  container: "#el",
  onComplete: (result) => console.log(result.consentToken),
});
widget.destroy();
```

### `overturo.popup(options): PopupHandle`

Opens a consent flow in a popup window.

```typescript
const popup = overturo.popup({
  sessionToken: "ses_...",
  onComplete: (result) => console.log(result.consentToken),
  onCancel: () => console.log("Cancelled"),
  width: 500,
  height: 700,
});
popup.close();
```

### `overturo.redirect(options): void`

Redirects to a consent flow (full-page navigation).

```typescript
overturo.redirect({
  flowId: "flw_...",
  redirectUri: "https://yourapp.com/callback",
  state: "csrf_token",
  scope: "openid profile email",
});
```

### How each way ends

A consent can be opened in a frame, in a window or by leaving the page. Each one tells your page how it ended, with the same outcome:

| Way | How it is opened | How your page learns the outcome |
|---|---|---|
| A frame | `overturo.consent.open({ flowId, container, mode: "embed" })` | `onComplete(outcome)` or `onCancel()` |
| A window | `overturo.consent.open({ flowId, container, mode: "popup" })` | `onComplete(outcome)` or `onCancel()`; the window closes itself |
| A redirect | `overturo.consent.open({ flowId, container, mode: "redirect", redirectUri, state })` | the person comes back to `redirectUri`; `overturo.consent.readReturn()` there gives the outcome |

```typescript
// On the page at redirectUri:
const back = overturo.consent.readReturn();
if (back) {
  // back.state is the state you passed to open(), unchanged: check it first.
  if (back.result === "granted") {
    // Send back.consentToken to your server, which exchanges it for the record.
  } else {
    // back.result === "declined"
  }
}
```

`redirectUri` is followed only when your application registered it (its origin is one of the application's allowed origins, or it is one of its redirect addresses). The address then carries `state`, `outcome` and, on a grant, `exchange_token`; a decline also carries `error=access_denied`. The token works once, for a few minutes.

A flow with a step a frame cannot show, such as a bank check, is opened in a window or by redirect. A proof from a wallet is asked in the frame too; while the frame asks it, the host page hears STATE with `kind_payload.wallet_proof` set to `open`, `in_progress` or `complete`, and nothing more. The frame the SDK makes carries `sandbox="allow-scripts allow-forms allow-same-origin allow-popups"` and `allow="digital-credentials-get"`. A frame you make yourself needs both: `allow-popups` lets the wallet open on the person's phone, and the permission lets the step use the browser's credential API.

### `overturo.exchange(params): Promise<ExchangeResult>`

Exchanges a consent token for claims, attestations, credentials, and tokens. **Requires `apiKey`** — use this on your server.

```typescript
const result = await overturo.exchange({
  sessionToken: "ses_...",
  consentToken: "ct_...",
});
// result.claims, result.attestations, result.credentials
// result.accessToken, result.idToken (if OAuth configured)
```

## The embedded consent field (`@overturo/js/field`)

A separate, explicitly loaded entry (`import "@overturo/js/field"` or `<script src="https://overturo.com/sdk/v1/overturo-field.js">`) registers `<overturo-consent-field>`: an Overturo-rendered consent control placed inside your own form. Attach it with the core facade:

```js
import { Overturo } from "@overturo/js"
import "@overturo/js/field"

const overturo = new Overturo({ publishableKey: "pk_live_…" })
overturo.forms.attach({ flowId: "flw_…", form: "#signup", field: "overturo-consent-field", subjectField: "#email" })
```

The element is form-associated (its `value` is the capture token once captured), emits `field:ready`, `field:state`, `field:complete` and `field:error` events, takes `flow`, `purposes`, `locale`, `theme` and `appearance` attributes, and never loads a font or fetches anything of its own. One field per flow per form.

## Style Overrides

The embed iframe accepts these style properties:

| Property       | Default         | Description     |
| -------------- | --------------- | --------------- |
| `width`        | `"100%"`        | CSS width       |
| `minHeight`    | `"400px"`       | CSS min-height  |
| `maxHeight`    | `"none"`        | CSS max-height  |
| `border`       | `"none"`        | CSS border      |
| `borderRadius` | `"0"`           | CSS border-radius |
| `background`   | `"transparent"` | CSS background  |

## A button of your own in the organisation's colour

The READY message (`branding.primary_color`, `branding.label_color`) and `discover()` (`application.primaryColor`, `application.labelColor`) give the organisation's brand colour and the colour of text on it. Draw a button of your own with `brandButtonStyle`, which follows the rule Overturo's pages follow: the label is white or near-black, whichever reads, and a colour below 3:1 against your page's background gets an edge in the label colour so the button stands out.

```ts
import { brandButtonStyle } from "@overturo/js"

// in onReady(payload): payload.branding.primary_color is null when the application has no brand colour
const style = brandButtonStyle(payload.branding.primary_color, "#ffffff") // your page's background
if (style) {
  button.style.background = style.background
  button.style.color = style.color
  // the edge sits inside the button, so it never changes its size
  button.style.outline = style.borderColor ? `2px solid ${style.borderColor}` : ""
  button.style.outlineOffset = style.borderColor ? "-2px" : ""
}
```

## Error Handling

```typescript
import {
  OverturoError,
  OverturoApiError,
  OverturoNetworkError,
  OverturoValidationError,
} from "@overturo/js";

try {
  await overturo.createSession({ flowId: "flw_invalid" });
} catch (err) {
  if (err instanceof OverturoApiError) {
    console.error(`API error ${err.status}:`, err.message);
  } else if (err instanceof OverturoNetworkError) {
    console.error("Network error:", err.message);
  } else if (err instanceof OverturoValidationError) {
    console.error("Validation:", err.message);
  }
}
```

## Framework Examples

### React

```tsx
import { useEffect, useRef } from "react";
import { Overturo } from "@overturo/js";

function ConsentFlow({ flowId }: { flowId: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const overturo = new Overturo({ publishableKey: "pk_live_..." });
    let handle: Awaited<ReturnType<typeof overturo.consent>> | null = null;

    overturo
      .consent({
        flowId,
        container: containerRef.current!,
        onComplete: (result) => console.log(result.consentToken),
      })
      .then((h) => (handle = h));

    return () => handle?.destroy();
  }, [flowId]);

  return <div ref={containerRef} />;
}
```

### Vue

```vue
<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { Overturo, type EmbedHandle } from "@overturo/js";

const props = defineProps<{ flowId: string }>();
const container = ref<HTMLDivElement>();
let handle: EmbedHandle | null = null;

onMounted(async () => {
  const overturo = new Overturo({ publishableKey: "pk_live_..." });
  handle = await overturo.consent({
    flowId: props.flowId,
    container: container.value!,
    onComplete: (result) => console.log(result.consentToken),
  });
});

onUnmounted(() => handle?.destroy());
</script>

<template>
  <div ref="container" />
</template>
```

### Vanilla JS

```html
<div id="consent"></div>
<script type="module">
  import { Overturo } from "@overturo/js";

  const overturo = new Overturo({ publishableKey: "pk_live_..." });
  const flow = await overturo.consent({
    flowId: "flw_...",
    container: "#consent",
    onComplete: (result) => {
      document.getElementById("consent").innerHTML =
        "<p>Done! Token: " + result.consentToken + "</p>";
    },
  });
</script>
```

## Browser Support

ES2020+: Chrome 80+, Firefox 80+, Safari 14+, Edge 80+.

## TypeScript

All types are exported and available:

```typescript
import type {
  OverturoOptions,
  ConsentOptions,
  ConsentResult,
  EmbedHandle,
  Session,
  ExchangeResult,
} from "@overturo/js";
```

## Contract and testing

This client is written against Overturo's published OpenAPI document, kept at
<https://github.com/overturo/openapi> and rendered at
<https://overturo.com/developers/openapi>, where each operation lists the SDKs that reach it. When the client and the API disagree, the
document is the authority; a change to it is a change to this client.

The test suite stubs recorded operations from the shared API response corpus
(<https://github.com/overturo/conformance>, `api_responses/`), vendored under
`__tests__/fixtures/api_responses`. Each recording was made against the real API and checked against
the published document before it was committed, so a passing suite means the
client parses what the API actually sends — not what a test author remembered.
Identifiers, timestamps and tokens in the recordings are placeholders
(`<PREFIX_ID:1>`, `2026-01-01T00:00:00Z`, `<TOKEN>`); the corpus README documents the
grammar.

Run the suite with `npm test`. When you add a test for a recorded operation, stub it
from the recording (`corpusResponse("Decisions_create")`) rather than writing the response by hand.

## License

Apache-2.0 — see [LICENSE](./LICENSE). Copyright 2026 Overturo Geneva Association.

## Authority records — use a backend SDK

This package is the browser UI-flow SDK, and the authority record
endpoints take server-side token scopes (`audit:verify`,
`disclosures:write`) that do not belong in a browser. Client methods
live in the backend SDKs — `@overturo/sdk` (`/receipts` subpath),
`overturo` (Python, `overturo.receipts`), and the `overturo` gem
(`delegate_ns.authorization_receipts` / `disclosure_receipts`) —
and signed-record verification lives in `@overturo/verify`
(`verifyRecord`).
