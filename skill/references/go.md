# AbsolutePay — Go quickstart

```bash
go get github.com/AbsolutePay/absolutepay-go
```

## Client

```go
import absolutepay "github.com/AbsolutePay/absolutepay-go"

ap := absolutepay.New(
    os.Getenv("ABSOLUTEPAY_API_KEY"),
    absolutepay.WithSigningSecret(os.Getenv("ABSOLUTEPAY_SIGNING_SECRET")),
    absolutepay.WithSandbox(os.Getenv("ENV") != "production"), // sandbox-api.absolutepay.io
    // absolutepay.WithBaseURL("https://api.absolutepay.io"),
)
```

Every call takes a `context.Context` first and returns `(value, error)`.

## Accept a payment — hosted checkout

```go
checkout, err := ap.Payments.CreateCheckout(ctx, absolutepay.CreateCheckoutParams{
    Reference:   orderID,
    Amount:      "19.99",   // string, not float
    Currency:    "USDT",
    Description: "Order " + orderID,
})
if err != nil { /* handle */ }
// Redirect the customer to checkout["checkoutUrl"]. Confirm via webhook and/or:
status, err := ap.Payments.GetCheckout(ctx, orderID)
```

## Send a payout (idempotent)

```go
batch, err := ap.Payouts.Create(ctx,
    absolutepay.PayoutParams{Items: []absolutepay.PayoutItem{ /* … */ }},
    absolutepay.WithIdempotencyKey(uuid.NewString()), // safe to retry
)
```

## Other resources

```go
bal, _  := ap.Balances.List(ctx)
inv, _  := ap.Invoices.Create(ctx, absolutepay.CreateInvoiceParams{Reference: "inv-1", Amount: "50.00", Currency: "USDT"})
// ap.Subscriptions, ap.GiftCards, ap.OffRamp, ap.Conversions, ap.Transactions, ap.Reconciliation, ap.Deposits, ap.Fees, ap.Refunds
```

## Errors

```go
_, err := ap.Payouts.Create(ctx, params)
if err != nil {
    var apErr *absolutepay.Error
    if errors.As(err, &apErr) {
        switch {
        case apErr.IsAuth():        // 401
        case apErr.IsRateLimited(): // 429 — back off
        default:                    // apErr.Status, apErr.Code, apErr.Message, apErr.RequestID
        }
    }
}
```

## Notes
- **Server-side only** — keep the API key on the backend.
- Lists are keyset-paginated (`Limit`, `Before` on the query struct; follow `NextCursor`).
- Pair with `references/webhooks.md`.
- Full reference: https://pkg.go.dev/github.com/AbsolutePay/absolutepay-go
