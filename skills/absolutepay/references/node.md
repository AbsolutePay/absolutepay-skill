# AbsolutePay — Node / TypeScript quickstart

```bash
npm install absolutepay        # 0.6.0+
```

## Client

```ts
import { AbsolutePay, AbsolutePayError } from "absolutepay";

const ap = new AbsolutePay({
  apiKey: process.env.ABSOLUTEPAY_API_KEY!,               // ap_live_… / ap_test_…
  signingSecret: process.env.ABSOLUTEPAY_SIGNING_SECRET,  // apisign_… — signs outbound requests
  sandbox: process.env.NODE_ENV !== "production",         // → sandbox-api.absolutepay.io
  // baseUrl: "https://api.absolutepay.io",               // override entirely if self-hosting a gateway
});
```

## Accept a payment — hosted checkout

`checkouts` is its own resource. `create` returns `{ token, checkoutUrl, payPath, status, expiresAt }`.

```ts
const checkout = await ap.checkouts.create({
  reference: order.id,                    // your order id
  amount: { amount: "19.99", currency: "USDT" },   // decimal string + currency, never a float
  description: `Order ${order.id}`,
  redirectUrl: "https://example.com/thanks",
  // customerEmail, expiresAt (epoch ms) — optional
});
res.redirect(checkout.checkoutUrl ?? checkout.payPath);

// Later, confirm settlement via the payment.succeeded webhook AND/OR poll:
const current = await ap.checkouts.get(checkout.token);
```

Manage a checkout: `ap.checkouts.list({ status, q, limit, before, order })`,
`ap.checkouts.update(token, { paused: true })` (pause a link; `redirectUrl`/`expiresAt`/`description`
also patchable, `null` clears), `ap.checkouts.del(token)` (void). `invoices` mirrors this exactly but
mints a deposit address up front — `chain` is **required** on `create`.

## Send a payout (idempotent — important)

```ts
import { randomUUID } from "node:crypto";

const batch = await ap.payouts.create(
  { items: [{ recipientAddress: "0x…", chain: "MATIC", amount: { amount: "5.00", currency: "USDT" } }] },
  { idempotencyKey: randomUUID() },   // sets Idempotency-Key; makes retries safe, never double-pays
);
```

## Balances, deposits, subscriptions, more

```ts
const { items: balances } = await ap.balances.list();

// Deposits (own-balance receive addresses)
const { items: chains } = await ap.deposits.chains();
const addr = await ap.deposits.createAddress({ chain: chains[0].chain });   // mint-or-return, idempotent
const { items: addresses } = await ap.deposits.addresses();

// Subscriptions — plans are NESTED under subscriptions.plans
await ap.subscriptions.plans.create(
  { merchantPlanNo: "plan-1", name: "Pro", amount: { amount: "9.99", currency: "USDT" }, interval: "MONTH", intervalCount: 1, totalCycles: 12, trialDays: 14 }, // trialDays optional (0–365): free trial before billing starts
  { idempotencyKey: randomUUID() },
);
const { items: plans } = await ap.subscriptions.plans.list();

// Conversions
const quote = await ap.conversions.quote({ sellCurrency: "USDT", buyCurrency: "USDC", sellAmount: "10" });
await ap.conversions.execute({ quoteId: quote.quoteId, sell: quote.sell, buy: quote.buy }, { idempotencyKey: randomUUID() });

// Also: ap.refunds, ap.giftcards, ap.offramp, ap.deposits.list (history), ap.fees.preview
```

## Pagination — uniform `{ items, nextCursor }`

List methods take `{ limit?, before?, order? }` (+ resource filters) and return `{ items, nextCursor }`.
Page by echoing `nextCursor` back as `before`; `nextCursor === null` means the last page.

```ts
let before: string | undefined;
do {
  const page = await ap.checkouts.list({ limit: 50, order: "desc", before });
  for (const c of page.items) { /* … */ }
  before = page.nextCursor ?? undefined;
} while (before);
```

## Errors

The error body is `{ code, title, detail }`, surfaced as `AbsolutePayError`.

```ts
try {
  await ap.payouts.create({ items }, { idempotencyKey });
} catch (e) {
  if (e instanceof AbsolutePayError) {
    if (e.isAuth) { /* 401 — bad/expired key */ }
    else if (e.isRateLimited) { /* 429 — back off + retry */ }
    else if (e.status === 409) { /* idempotency conflict / in-progress — inspect e.code */ }
    else { /* e.status, e.code, e.detail */ }
  } else throw e;
}
```

## Notes
- **Server-side only** — never expose the API key to the browser; proxy from your backend.
- Pair with `references/webhooks.md` to react to settlement events.
- Full endpoint ↔ SDK map: `references/api-reference.md`. Per-symbol reference: https://absolutepay.github.io/absolutepay-js
