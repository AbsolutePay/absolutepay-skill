# Best practices

Build an integration that never loses or double-counts money and scales without hitting rate limits.
Full guide: https://docs.absolutepay.io/best-practices

## Three nets

Never rely on a single signal:

1. **Webhook** (fast path) — fulfil on `payment.succeeded` / `payout.settled`.
2. **Polling** (fallback) — read the order back by its token when a webhook is missed.
3. **Reconciliation** (backstop) — a scheduled job matching the settled feed against your own ledger.

Never fulfil on the create response or the browser redirect params — only a terminal `PAID`, confirmed
server-side.

## Poll at scale

The read limit is **100 req/s per API key** (separate read/write buckets). Naive per-order polling
blows it at a few thousand open orders. Rules:

- **Centralise** polling in one worker with a **shared limiter** sized under the ceiling — not per web
  request. More workers on one key is not more budget; it's one bucket.
- **Tiered backoff with jitter:** `5s → 10s → 30s → 1m → 3m → 5m → 10m → 30m → stop`. About 8 reads per
  order, almost all in the slow tiers.
- **Poll only the un-settled set.** Drop an order the moment it's terminal or expired. Orders expire on
  their own — hosted checkouts and links need no explicit close.
- **Honor `Retry-After`** on a 429; never hard-code a send rate.

Loop shape (the helpers are yours):

```
limiter = TokenBucket(80/s)                  // headroom under the 100/s read ceiling
TIERS   = [5s, 10s, 30s, 1m, 3m, 5m, 10m, 30m]

for each order due for its next tier:
  await limiter.acquire()                    // stay under the read bucket
  s = ap.checkouts.get(order.token).status   // a READ
  if s == PAID:    fulfilOnce(order); drop(order)   // idempotent with the webhook path
  elif expired:    drop(order)
  else:            order.nextPollAt = now + TIERS[order.tier++] + jitter()
```

The webhook clears most orders first, so you only ever poll the small tail it missed.

## Idempotency

- Deliveries are at-least-once. **Dedupe on `event.id`** with a unique index, and make the state
  transition itself idempotent (act only on a non-terminal order).
- **`Idempotency-Key` on every money-moving POST** (payouts, refunds, conversions, …). One key per
  operation, stored on your row, reused on retry. Crypto settlement is irreversible — a duplicate payout
  can't be recalled.
- Only definitive responses (2xx or a non-429 4xx) are cached; a transient 5xx/429 releases the claim,
  so a same-key retry genuinely re-runs.

## Rate limits

- 100 req/s read + 100 req/s write, per key, separate buckets; `X-RateLimit-Limit` on every response,
  `Retry-After` on a 429; fails open on a limiter outage.
- Cap client concurrency under the bucket, react to `Retry-After`, and use one app (key) per integration
  surface for isolation and more headroom. Sandbox still enforces the API limit — only the self-serve
  sign-up/verification throttles are relaxed there.

## Secrets & webhooks

- Three secrets, server-side only, never logged, rotated: API key (`ap_live_`/`ap_test_`), signing
  secret (`apisign_`), webhook secret (`whsec_`).
- Verify every webhook before trusting it: recompute the HMAC on the **raw bytes**, compare
  **timing-safe**, reject stale timestamps (replay), dedupe on `event.id`, and **persist before you
  ack** — never ack an event you haven't recorded. The SDK `constructEvent` helper does verify +
  freshness + parse in one call.
- Pin your origin with the per-app IP allowlist, and set the webhook URL + allowlist **before** approval
  (editing a live app re-triggers review).

## Activation is asynchronous

A workspace can accept or move money only once **active** (KYC/KYB cleared and the payment account
provisioned). Provisioning lags KYC. Lifecycle: `draft → verifying → provisioning → active` (`frozen` =
held). Expect a `403` before active — poll the status, show a "setting up" state, and don't assume
instant activation.

## Money amounts

- Decimal strings end to end (≤ 6 dp) — never floats.
- Match currency **and** chain exactly; funds sent on the wrong network are unrecoverable.
- The fee is a disclosed markup (`fee = network fee + margin`), so the settled amount differs from the
  order amount — preview it before creating. On a `PARTIAL` payout batch the delivered amount can differ
  from requested; reconcile per suborder.

## Choose the right flow

- **Checkout** — hosted link, the payer picks asset + network. **Invoice** — you fix the chain, the
  deposit address is minted up front. **Deposit address** — a permanent top-up address for your own
  balance (get-or-create: reuse it, don't mint one per request).
- The app that **creates** an order receives its webhooks. Create and listen on the same app.
