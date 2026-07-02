# AbsolutePay — Python quickstart

```bash
pip install absolutepay
```

## Client

```python
import os
from absolutepay import AbsolutePay, Error

ap = AbsolutePay(
    api_key=os.environ["ABSOLUTEPAY_API_KEY"],
    signing_secret=os.environ.get("ABSOLUTEPAY_SIGNING_SECRET"),  # for outbound request signing
    sandbox=os.environ.get("ENV") != "production",                # sandbox-api.absolutepay.io
    # base_url="https://api.absolutepay.io",                       # override if self-hosting
)
```

## Accept a payment — hosted checkout

```python
checkout = ap.payments.create_checkout(
    reference=order_id,       # your order id
    amount="19.99",           # string, not float
    currency="USDT",
    description=f"Order {order_id}",
)
# Redirect the customer to checkout["checkoutUrl"].
# Confirm later via webhook (payment.succeeded) and/or:
status = ap.payments.get_checkout(order_id)
```

## Send a payout (idempotent)

```python
import uuid

batch = ap.payouts.create(
    {"items": [{ ... }]},                       # one item per recipient
    idempotency_key=str(uuid.uuid4()),          # safe to retry; never double-pays
)
```

## Other resources

```python
balances = ap.balances.list()
invoice  = ap.invoices.create(reference="inv-1", amount="50.00", currency="USDT")
plans    = ap.subscriptions.list_plans()
# ap.giftcards, ap.offramp, ap.conversions, ap.transactions, ap.reconciliation, ap.deposits, ap.fees, ap.refunds
```

## Errors

```python
from absolutepay import Error

try:
    ap.payouts.create({"items": items}, idempotency_key=key)
except Error as e:
    if e.is_auth:            # 401
        ...
    elif e.is_rate_limited: # 429 — back off + retry
        ...
    else:
        ...  # e.status, e.code, e.message, e.request_id
```

## Notes
- **Server-side only** — keep the API key on the backend.
- Lists are keyset-paginated: pass `limit=`, `before=`; follow the returned `nextCursor`.
- Pair with `references/webhooks.md`.
- Full reference: https://absolutepay.github.io/absolutepay-python
