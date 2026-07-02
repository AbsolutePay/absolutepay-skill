---
name: absolutepay
description: >-
  Integrate AbsolutePay (crypto payments) into an app — accept crypto checkout, send payouts,
  run subscriptions / invoices / gift cards / off-ramp / conversions, and verify webhooks. Use the
  official SDKs (Node, Python, Go) or the signed REST API. Trigger when the user wants to add
  AbsolutePay, accept crypto payments, wire payouts, or handle AbsolutePay webhooks.
---

# Integrate AbsolutePay

AbsolutePay is a crypto-payments platform (accept crypto, pay out crypto, subscriptions, invoices,
gift cards, off-ramp). This skill helps you integrate it **correctly and safely** in someone's app.

## Step 1 — use the official SDK (strongly preferred)

The SDKs sign every request for you and ship typed helpers. Match the app's language:

| Language | Install | Reference |
| --- | --- | --- |
| Node / TypeScript | `npm install absolutepay` | `references/node.md` |
| Python | `pip install absolutepay` | `references/python.md` |
| Go | `go get github.com/AbsolutePay/absolutepay-go` | `references/go.md` |
| Anything else | signed REST API | `references/rest-api.md` |

If the bundled `references/` files are present, read the one for the chosen language before writing code.
This SKILL.md is self-contained enough to integrate from on its own — the shared model + per-language
client setup are below.

## Step 2 — create the client (server-side only)

**Node / TypeScript**
```ts
import { AbsolutePay } from "absolutepay";
const ap = new AbsolutePay({
  apiKey: process.env.ABSOLUTEPAY_API_KEY!,               // from the dashboard (Developers → Apps)
  signingSecret: process.env.ABSOLUTEPAY_SIGNING_SECRET,  // shown once when you create/rotate the key
  sandbox: process.env.NODE_ENV !== "production",         // true → sandbox-api.absolutepay.io
});
```

**Python**
```python
import os
from absolutepay import AbsolutePay
ap = AbsolutePay(
    api_key=os.environ["ABSOLUTEPAY_API_KEY"],
    signing_secret=os.environ.get("ABSOLUTEPAY_SIGNING_SECRET"),
    sandbox=os.environ.get("ENV") != "production",
)
```

**Go** (every method takes `ctx` first, returns `(value, error)`)
```go
ap := absolutepay.New(
    os.Getenv("ABSOLUTEPAY_API_KEY"),
    absolutepay.WithSigningSecret(os.Getenv("ABSOLUTEPAY_SIGNING_SECRET")),
    absolutepay.WithSandbox(os.Getenv("ENV") != "production"),
)
```

- **Keys:** sign up at the AbsolutePay dashboard, create an app under **Developers → Apps**, grant it
  scopes, copy the **API key** and the **signing secret**. Sandbox keys start `ap_test_`, live `ap_live_`.
- The **API key must never reach a browser or mobile client.** All calls go through the app's backend.
- No SDK for the language? Sign requests yourself — the scheme is in `references/rest-api.md` (canonical
  `METHOD\npath\nts\nnonce\nsha256(body)`, HMAC-SHA512, sent as `X-AbsolutePay-Timestamp/Nonce/Signature`).

## Step 3 — the core flows (full code in `references/`)

- **Accept a payment (hosted checkout):** `ap.payments.createCheckout({...})` → redirect the customer to
  the returned checkout URL. Confirm completion via webhook + a status poll.
- **Balances:** `ap.balances.list()`.
- **Payouts (always idempotent):** `ap.payouts.create({ items: [...] }, { idempotencyKey })`.
- **Other:** `ap.invoices`, `ap.subscriptions`, `ap.giftcards`, `ap.offramp`, `ap.conversions`,
  `ap.transactions`, `ap.reconciliation`, `ap.deposits`. **Every operation's REST endpoint + exact
  Node/Python/Go call is catalogued in `references/api-reference.md` — consult it for anything beyond
  the flows above.**
- **Webhooks:** verify on the RAW body, then act idempotently on `event.id`:
  ```ts
  import { constructEvent } from "absolutepay";
  // Express: use express.raw({type:"application/json"}), NOT express.json()
  const event = constructEvent(rawBody, req.headers, process.env.ABSOLUTEPAY_SIGNING_SECRET!);
  if (event.type === "payment.succeeded") { /* fulfil event.data.orderRef */ }
  ```
  Python: `construct_event(raw_body, headers, secret)`; Go: `absolutepay.ConstructEvent(raw, r.Header, secret)`.
  Events: `payment.succeeded` · `payment.failed` · `charge.refunded` · `payout.settled|partial|failed`.
  Full handlers + the raw-HMAC scheme (if no SDK): `references/webhooks.md`.

## Rules that matter (do not skip)

1. **Server-side only** — the API key stays on the backend; proxy every call.
2. **Verify every webhook on the RAW body** before trusting it, and key your processing on `event.id`
   (deliveries are at-least-once). See `references/webhooks.md`.
3. **Idempotency key on every money-moving POST** (payouts especially) so a retry can't double-pay.
4. **Amounts are decimal strings** (`"10.50"`), positive, ≤ 6 fraction digits — never floats.
5. **Crypto is irreversible** — no card-style chargebacks; a refund is a new outbound transaction.
6. **Webhooks + polling** — treat webhooks as the fast path; also poll order/payout status as a fallback.
7. **Errors** — the SDKs throw a typed error (`AbsolutePayError` with `.status`, `.code`, `.isAuth`,
   `.isRateLimited`); handle auth (401), rate-limit (429), and validation (400) distinctly.

## Docs & references

- Guides + REST reference: **https://docs.absolutepay.io**
- Per-symbol SDK refs: Node `https://absolutepay.github.io/absolutepay-js` · Python
  `https://absolutepay.github.io/absolutepay-python` · Go `https://pkg.go.dev/github.com/AbsolutePay/absolutepay-go`
- **Complete surface — every endpoint mapped to the Node/Python/Go SDK call: `references/api-reference.md`.**
- Bundled quickstarts: `references/node.md`, `references/python.md`, `references/go.md`,
  `references/webhooks.md`, `references/rest-api.md`.
