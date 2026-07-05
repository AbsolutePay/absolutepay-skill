# AbsolutePay — signed REST API (no SDK)

Use this only when there's no SDK for the language. Otherwise prefer the SDK — it does all of the
below for you.

- **Base URL:** `https://api.absolutepay.io` (production) · `https://sandbox-api.absolutepay.io` (sandbox)
- **Auth:** `Authorization: Bearer <API key>` on every request.
- **Request signing:** in addition to the bearer token, each request is signed with the app's **signing
  secret** and carries three headers.

## The signing scheme (`apisign_`)

Build a canonical string, HMAC-SHA512 it with the signing secret, hex-encode, and send:

```
canonical = METHOD + "\n" + path + "\n" + timestamp + "\n" + nonce + "\n" + sha256hex(rawBody)
signature = hex( HMAC_SHA512(signingSecret, canonical) )
```

Headers on every call:

| Header | Value |
| --- | --- |
| `Authorization` | `Bearer <API key>` |
| `X-AbsolutePay-Timestamp` | current epoch **milliseconds** |
| `X-AbsolutePay-Nonce` | a unique random string per request (single-use) |
| `X-AbsolutePay-Signature` | the hex HMAC-SHA512 above |

Rules: `METHOD` upper-case; `path` is the request path incl. query string, no host; `rawBody` is the
exact bytes sent (empty string for GET); the timestamp must be within **±5 minutes** of server time; each
nonce is accepted **once** (replays are rejected). Money-moving POSTs also accept an `Idempotency-Key`
header — send a UUID so retries don't double-charge.

## Reference signer (JavaScript, no deps)

```js
import { createHash, createHmac, randomUUID } from "node:crypto";

function signedHeaders({ apiKey, signingSecret, method, path, body = "" }) {
  const ts = String(Date.now());
  const nonce = randomUUID();
  const bodyHash = createHash("sha256").update(body).digest("hex");
  const canonical = `${method.toUpperCase()}\n${path}\n${ts}\n${nonce}\n${bodyHash}`;
  const signature = createHmac("sha512", signingSecret).update(canonical).digest("hex");
  return {
    Authorization: `Bearer ${apiKey}`,
    "X-AbsolutePay-Timestamp": ts,
    "X-AbsolutePay-Nonce": nonce,
    "X-AbsolutePay-Signature": signature,
    "Content-Type": "application/json",
  };
}

// Example: create a checkout — amount is a { amount, currency } object
const body = JSON.stringify({ reference: "order-1", amount: { amount: "19.99", currency: "USDT" } });
const res = await fetch("https://api.absolutepay.io/v1/checkouts", {
  method: "POST",
  headers: signedHeaders({ apiKey, signingSecret, method: "POST", path: "/v1/checkouts", body }),
  body,
});
```

## Responses & errors
- Success: `2xx` with a JSON body.
- Errors: a JSON problem object `{ code, title, detail? }` with the matching HTTP status (`400`
  validation, `401` auth, `403` forbidden/scope, `429` rate-limited, `5xx` server). Retry `429`/`5xx`
  with backoff; never blindly retry a money-moving POST without the same `Idempotency-Key`. A `409` is an
  idempotency conflict / in-progress request.
- Amounts are decimal strings, positive, ≤ 6 fraction digits — always `{ "amount": "…", "currency": "…" }`.
- **List endpoints** take `?limit=&before=&order=` (+ filters) and return `{ "items": [...], "nextCursor": "…" }`
  (`order` = `asc|desc`). Page by sending the previous `nextCursor` back as `before`; a null `nextCursor`
  is the last page. Refund/conversion/reconciliation lists also carry a `total`.

## Full REST reference
Every endpoint, field, and code sample: **https://docs.absolutepay.io** (the `/api` reference).
