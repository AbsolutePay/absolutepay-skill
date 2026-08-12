# AbsolutePay — Python quickstart

```bash
pip install absolutepay        # 0.5.0+
```

## Client

```python
import os
from absolutepay import AbsolutePay, AbsolutePayError

ap = AbsolutePay(
    api_key=os.environ["ABSOLUTEPAY_API_KEY"],                     # ap_live_… / ap_test_…
    signing_secret=os.environ.get("ABSOLUTEPAY_SIGNING_SECRET"),  # apisign_… — signs outbound requests
    sandbox=os.environ.get("ENV") != "production",                # → sandbox-api.absolutepay.io
    # base_url="https://api.absolutepay.io",                       # override if self-hosting
)
```

## Accept a payment — hosted checkout

`checkouts` is its own resource. `create` returns a dict with `token`, `checkoutUrl`, `payPath`, `status`.

```python
checkout = ap.checkouts.create(
    reference=order_id,
    amount={"amount": "19.99", "currency": "USDT"},   # decimal string + currency, never float
    description=f"Order {order_id}",
    redirect_url="https://example.com/thanks",
)
# Redirect the customer to checkout["checkoutUrl"] (or checkout["payPath"]).
# Confirm later via the payment.succeeded webhook and/or:
current = ap.checkouts.get(checkout["token"])
```

Manage: `ap.checkouts.list(status=..., q=..., limit=..., before=..., order=...)`,
`ap.checkouts.update(token, paused=True)` (also `redirect_url`/`expires_at`/`description`),
`ap.checkouts.delete(token)` (void). `invoices` mirrors this but mints an address up front —
`chain` is **required** on `create`.

## Send a payout (idempotent)

```python
import uuid

batch = ap.payouts.create(
    {"items": [{"recipientAddress": "0x…", "chain": "MATIC", "amount": {"amount": "5.00", "currency": "USDT"}}]},
    idempotency_key=str(uuid.uuid4()),          # sets Idempotency-Key; safe to retry, never double-pays
)
```

## Balances, deposits, subscriptions, more

```python
balances = ap.balances.list()["items"]

# Deposits (own-balance receive addresses)
chains = ap.deposits.chains()["items"]
addr = ap.deposits.create_address(chain=chains[0]["chain"])   # mint-or-return, idempotent
addresses = ap.deposits.addresses()["items"]

# Subscriptions — plans are NESTED under subscriptions.plans
ap.subscriptions.plans.create(
    merchant_plan_no="plan-1", name="Pro",
    amount={"amount": "9.99", "currency": "USDT"},
    interval="MONTH", interval_count=1, total_cycles=12,
    trial_days=14,  # optional (0–365): free trial before billing starts
    idempotency_key=str(uuid.uuid4()),
)
plans = ap.subscriptions.plans.list()["items"]

# Conversions
quote = ap.conversions.quote(sell_currency="USDT", buy_currency="USDC", sell_amount="10")
ap.conversions.execute(quote_id=quote["quoteId"], sell=quote["sell"], buy=quote["buy"], idempotency_key=str(uuid.uuid4()))

# Also: ap.refunds, ap.giftcards, ap.offramp, ap.deposits.list() (history), ap.fees.preview
```

## Pagination — uniform `{ items, nextCursor }`

List methods take `limit=`, `before=`, `order=` (+ filters) and return `{"items": [...], "nextCursor": ...}`.
Page by echoing `nextCursor` back as `before`; `nextCursor is None` means the last page.

```python
before = None
while True:
    page = ap.checkouts.list(limit=50, order="desc", before=before)
    for c in page["items"]:
        ...
    before = page.get("nextCursor")
    if not before:
        break
```

## Errors

The error body is `{ code, title, detail }`, raised as `AbsolutePayError`.

```python
from absolutepay import AbsolutePayError

try:
    ap.payouts.create({"items": items}, idempotency_key=key)
except AbsolutePayError as e:
    if e.is_auth:              # 401
        ...
    elif e.is_rate_limited:   # 429 — back off + retry
        ...
    elif e.status == 409:     # idempotency conflict / in-progress — inspect e.code
        ...
    else:
        ...  # e.status, e.code, e.detail
```

## Notes
- **Server-side only** — keep the API key on the backend.
- Pair with `references/webhooks.md`.
- Full endpoint ↔ SDK map: `references/api-reference.md`. Per-symbol reference: https://absolutepay.github.io/absolutepay-python
