# AbsolutePay — Node / TypeScript quickstart

```bash
npm install absolutepay
```

## Client

```ts
import { AbsolutePay, AbsolutePayError } from "absolutepay";

const ap = new AbsolutePay({
  apiKey: process.env.ABSOLUTEPAY_API_KEY!,               // ap_live_… / ap_test_…
  signingSecret: process.env.ABSOLUTEPAY_SIGNING_SECRET,  // only needed for outbound request signing
  sandbox: process.env.NODE_ENV !== "production",         // sandbox-api.absolutepay.io
  // baseUrl: "https://api.absolutepay.io",               // override entirely if self-hosting a gateway
});
```

## Accept a payment — hosted checkout

```ts
const checkout = await ap.payments.createCheckout({
  reference: order.id,           // your order id (idempotent per reference)
  amount: "19.99",               // decimal string, not a float
  currency: "USDT",
  description: `Order ${order.id}`,
  // customerEmail, expiresAt, etc. — see the SDK reference
});
// Redirect the customer to checkout.checkoutUrl (or render checkout.payPath).
res.redirect(checkout.checkoutUrl);

// Later, confirm settlement via a webhook (payment.succeeded) AND/OR poll:
const status = await ap.payments.getCheckout(order.id);
```

## Send a payout (idempotent — important)

```ts
import { randomUUID } from "node:crypto";

const batch = await ap.payouts.create(
  { items: [{ /* recipient, amount, currency, chain — see reference */ }] },
  { idempotencyKey: randomUUID() },   // makes retries safe; never double-pays
);
```

## Balances, invoices, subscriptions, more

```ts
const { balances } = await ap.balances.list();
const invoice     = await ap.invoices.create({ reference: "inv-1", amount: "50.00", currency: "USDT" });
const plans       = await ap.subscriptions.listPlans();
const quote       = await ap.conversions.quote({ /* … */ });
// Also: ap.giftcards, ap.offramp, ap.transactions, ap.reconciliation, ap.deposits, ap.fees, ap.refunds
```

## Errors

```ts
try {
  await ap.payouts.create({ items }, { idempotencyKey });
} catch (e) {
  if (e instanceof AbsolutePayError) {
    if (e.isAuth) { /* 401 — bad/expired key */ }
    else if (e.isRateLimited) { /* 429 — back off + retry */ }
    else { /* e.status, e.code, e.message, e.requestId */ }
  } else throw e;
}
```

## Notes
- **Server-side only** — never expose the API key to the browser; proxy from your backend.
- List endpoints are **keyset-paginated**: pass `{ limit, before }`, follow `page.nextCursor`.
- Pair with `references/webhooks.md` to react to settlement events.
- Full per-symbol reference: https://absolutepay.github.io/absolutepay-js
