# AbsolutePay — Go quickstart

```bash
go get github.com/AbsolutePay/absolutepay-go@v0.5.0
```

## Client

```go
import absolutepay "github.com/AbsolutePay/absolutepay-go"

ap, err := absolutepay.New(
    os.Getenv("ABSOLUTEPAY_API_KEY"),                                  // first positional arg is the API key
    absolutepay.WithSigningSecret(os.Getenv("ABSOLUTEPAY_SIGNING_SECRET")),
    absolutepay.WithSandbox(os.Getenv("ENV") != "production"),         // → sandbox-api.absolutepay.io
    // absolutepay.WithBaseURL("https://api.absolutepay.io"),
)
if err != nil { /* handle */ }
```

Every call takes a `context.Context` first and returns `(value, error)`. Lists return
`absolutepay.Page[T]{ Items, NextCursor }`.

## Accept a payment — hosted checkout

`Checkouts` is its own resource. `Create` returns the checkout (`token`, `checkoutUrl`, `payPath`, `status`).

```go
res, err := ap.Checkouts.Create(ctx, absolutepay.CheckoutParams{
    Reference:   orderID,
    Amount:      absolutepay.Money{Amount: "19.99", Currency: "USDT"},   // string + currency, never float
    RedirectURL: "https://example.com/thanks",
})
if err != nil { /* handle */ }
// Redirect the customer to res["checkoutUrl"]. Confirm via the payment.succeeded webhook and/or:
current, err := ap.Checkouts.Get(ctx, res["token"].(string))
```

Manage: `ap.Checkouts.List(ctx, absolutepay.ListQuery{Status: "OPEN", Limit: 5, Order: absolutepay.OrderDesc})`,
`ap.Checkouts.Update(ctx, token, absolutepay.ResourceUpdate{Paused: &paused})`,
`ap.Checkouts.Delete(ctx, token)` (void). `Invoices` mirrors this but mints an address up front —
`Chain` is **required** on `InvoiceParams`.

## Send a payout (idempotent)

```go
batch, err := ap.Payouts.Create(ctx,
    absolutepay.PayoutParams{Items: []absolutepay.PayoutItem{
        {RecipientAddress: "0x…", Chain: "MATIC", Amount: absolutepay.Money{Amount: "5.00", Currency: "USDT"}},
    }},
    absolutepay.WithIdempotencyKey(uuid.NewString()),   // sets Idempotency-Key; safe to retry
)
```

## Balances, deposits, subscriptions, more

```go
bal, _ := ap.Balances.List(ctx)                                     // bal.Items

// Deposits (own-balance receive addresses)
chains, _ := ap.Deposits.Chains(ctx)
addr, _   := ap.Deposits.CreateAddress(ctx, "TRON")                 // NOTE: positional chain string
addrs, _  := ap.Deposits.Addresses(ctx, absolutepay.AddressQuery{})

// Subscriptions — plans are NESTED under Subscriptions.Plans
ap.Subscriptions.Plans.Create(ctx, absolutepay.PlanParams{
    MerchantPlanNo: "plan-1", Name: "Pro",
    Amount: absolutepay.Money{Amount: "9.99", Currency: "USDT"},
    Interval: "MONTH", IntervalCount: 1, TotalCycles: 12,
    TrialDays: 14, // optional (0–365): free trial before billing starts
}, absolutepay.WithIdempotencyKey(uuid.NewString()))
plans, _ := ap.Subscriptions.Plans.List(ctx)

// Conversions
q, _ := ap.Conversions.Quote(ctx, absolutepay.QuoteParams{SellCurrency: "USDT", BuyCurrency: "USDC", SellAmount: "10"})

// Also: ap.Refunds, ap.GiftCards, ap.OffRamp, ap.Deposits.List (history), ap.Fees.Preview
```

## Pagination — uniform `Page[T]{ Items, NextCursor }`

List query structs carry `Limit`, `Before`, `Order` (+ filters). Page by feeding `NextCursor` back as `Before`;
an empty `NextCursor` means the last page.

```go
before := ""
for {
    page, err := ap.Checkouts.List(ctx, absolutepay.ListQuery{Limit: 50, Order: absolutepay.OrderDesc, Before: before})
    if err != nil { break }
    for _, c := range page.Items { _ = c }
    if page.NextCursor == "" { break }
    before = page.NextCursor
}
```

## Errors

The error body is `{ code, title, detail }`, surfaced as `*absolutepay.Error`.

```go
_, err := ap.Payouts.Create(ctx, params, absolutepay.WithIdempotencyKey(key))
if err != nil {
    var apErr *absolutepay.Error
    if errors.As(err, &apErr) {
        switch {
        case apErr.IsAuth():          // 401
        case apErr.IsRateLimited():   // 429 — back off
        case apErr.Status == 409:     // idempotency conflict / in-progress — inspect apErr.Code
        default:                      // apErr.Status, apErr.Code, apErr.Detail
        }
    }
}
```

## Notes
- **Server-side only** — keep the API key on the backend.
- Pair with `references/webhooks.md`.
- Full endpoint ↔ SDK map: `references/api-reference.md`. Per-symbol reference: https://pkg.go.dev/github.com/AbsolutePay/absolutepay-go
