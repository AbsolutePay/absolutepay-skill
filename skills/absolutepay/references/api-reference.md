# AbsolutePay — complete API & SDK reference

Every customer-facing AbsolutePay operation, with its REST endpoint and the exact **Node**, **Python**,
and **Go** SDK call. Use this as the authoritative catalog when generating integration code.

- **Base URLs:** production `https://api.absolutepay.io` · sandbox `https://sandbox-api.absolutepay.io`
  (Node `{ sandbox: true }`, Python `sandbox=True`, Go `absolutepay.WithSandbox(true)`).
- **The SDKs sign every request and paginate for you.** You pass an API key (`ap_live_…` / `ap_test_…`)
  and a signing secret (`apisign_…`); the client computes the required per-request signature headers.
- **47 operations across 13 resources.** All are covered below with a typed SDK helper. The 6 public
  hosted-checkout endpoints need no key and live under the `invoices.public` sub-resource.

### Client setup

```ts
// Node — npm i absolutepay
import { AbsolutePay } from "absolutepay";
const ap = new AbsolutePay({ apiKey: process.env.ABSOLUTEPAY_API_KEY!, signingSecret: process.env.ABSOLUTEPAY_SIGNING_SECRET! });
```
```python
# Python — pip install absolutepay
from absolutepay import AbsolutePay
ap = AbsolutePay(api_key=..., signing_secret=...)   # synchronous client
```
```go
// Go — go get github.com/AbsolutePay/absolutepay-go
ap, _ := absolutepay.New(apiKey, absolutepay.WithSigningSecret(signingSecret))
ctx := context.Background()
```

---

## Resource index

| Resource | Purpose | SDK accessor |
|---|---|---|
| **balances** | Read wallet balances | `ap.balances` |
| **fees** | Preview the fee on an order before transacting | `ap.fees` |
| **payments** | Hosted pay-in checkout orders (accept money) | `ap.payments` |
| **refunds** | Refund a settled order | `ap.refunds` |
| **payouts** | Batch on-chain payouts (send money) | `ap.payouts` |
| **conversions** | Quote + execute crypto/stablecoin conversions | `ap.conversions` |
| **invoices** | Invoices, checkout links + public by-token pay flow | `ap.invoices` (public: `ap.invoices.public`) |
| **subscriptions** | Recurring plans + customer subscriptions | `ap.subscriptions` |
| **giftcards** | Issue + track prepaid gift cards | `ap.giftcards` |
| **offramp** | OTC crypto → fiat bank withdrawals | `ap.offramp` |
| **transactions** | Unified ledger / reconciliation feed | `ap.transactions` |
| **reconciliation** | Settled collections + payout suborders by time range | `ap.reconciliation` |
| **deposits** | On-chain deposit networks + permanent addresses | `ap.deposits` |

---

## balances

**List balances** — per-asset available balances.
`REST: GET /v1/balances`
- Node `ap.balances.list()`
- Python `ap.balances.list()`
- Go `ap.Balances.List(ctx)`

**Balance summary** — all assets FX-converted and summed into one quote currency.
`REST: GET /v1/balances/summary`
- Node `ap.balances.summary({ quote: "USDT" })`
- Python `ap.balances.summary(quote="USDT")`
- Go `ap.Balances.Summary(ctx, "USDT")`

---

## fees

**Preview fee** — the fee that would apply to an order before you transact.
`REST: GET /v1/fees/preview`
- Node `ap.fees.preview({ amount: "100.00", currency: "USDT" })`
- Python `ap.fees.preview(amount="100.00", currency="USDT")`
- Go `ap.Fees.Preview(ctx, "100.00", "USDT", "CHECKOUT")`

---

## payments

**Create checkout** — open a hosted pay-in order.
`REST: POST /v1/checkout`
- Node
  ```ts
  ap.payments.createCheckout({
    merchantTradeNo: "order-123",
    amount: { amount: "49.99", currency: "USDT" },
    chain: "MATIC",
    merchantUserId: 1001,
    goodsName: "Pro plan",
  })
  ```
- Python
  ```python
  ap.payments.create_checkout(
      merchant_trade_no="order-123",
      amount={"amount": "49.99", "currency": "USDT"},
      chain="MATIC",
      merchant_user_id=1001,
      goods_name="Pro plan",
  )
  ```
- Go
  ```go
  ap.Payments.CreateCheckout(ctx, absolutepay.CheckoutParams{
      MerchantTradeNo: "order-123",
      Amount:          absolutepay.Money{Amount: "49.99", Currency: "USDT"},
      Chain:           "MATIC",
      MerchantUserID:  1001,
      GoodsName:       "Pro plan",
  })
  ```

**Get checkout** — poll an order's status by your trade number.
`REST: GET /v1/checkout/{merchantTradeNo}`
- Node `ap.payments.getCheckout("order-123")`
- Python `ap.payments.get_checkout("order-123")`
- Go `ap.Payments.GetCheckout(ctx, "order-123")`

---

## refunds

**Create refund** — full or partial refund of a settled order.
`REST: POST /v1/refunds`
- Node `ap.refunds.create({ merchantTradeNo: "order-123", amount: { amount: "49.99", currency: "USDT" }, reason: "customer request" })`
- Python `ap.refunds.create(merchant_trade_no="order-123", amount={"amount": "49.99", "currency": "USDT"}, reason="customer request")`
- Go `ap.Refunds.Create(ctx, absolutepay.RefundParams{MerchantTradeNo: "order-123", Amount: absolutepay.Money{Amount: "49.99", Currency: "USDT"}, Reason: "customer request"})`

**Get refund** — refund status by id.
`REST: GET /v1/refunds/{id}`
- Node `ap.refunds.get("rf_123")`
- Python `ap.refunds.get("rf_123")`
- Go `ap.Refunds.Get(ctx, "rf_123")`

---

## payouts

Batch payouts are idempotent via an `Idempotency-Key` (the SDKs let you pass one).

**Create payout** — batch on-chain payout to one or more recipients.
`REST: POST /v1/payouts`
- Node `ap.payouts.create({ items: [/* { recipientAddress, chain, amount: { amount, currency }, memo? } */] })`
- Python `ap.payouts.create([{"recipientAddress": "0x…", "chain": "MATIC", "amount": {"amount": "5.00", "currency": "USDT"}}])`
- Go `ap.Payouts.Create(ctx, []absolutepay.PayoutItem{{RecipientAddress: "0x…", Chain: "MATIC", Amount: absolutepay.Money{Amount: "5.00", Currency: "USDT"}}})`

**Payout options** — supported chains + withdraw fee/limits for a currency.
`REST: GET /v1/payouts/options`
- Node `ap.payouts.options({ currency: "USDT" })`
- Python `ap.payouts.options(currency="USDT")`
- Go `ap.Payouts.Options(ctx, "USDT")`

**Get payout** — payout status by id.
`REST: GET /v1/payouts/{id}`
- Node `ap.payouts.get("po_123")`
- Python `ap.payouts.get("po_123")`
- Go `ap.Payouts.Get(ctx, "po_123")`

---

## conversions

**Quote conversion** — preview a convert (sell → buy).
`REST: POST /v1/conversions/quote`
- Node `ap.conversions.quote({ /* sell + buy currency / amount */ })`
- Python `ap.conversions.quote(sell_currency="USDT", buy_currency="BTC", sell_amount="100")`
- Go `ap.Conversions.Quote(ctx, absolutepay.QuoteParams{SellCurrency: "USDT", BuyCurrency: "BTC", SellAmount: "100"})`

**Execute conversion** — execute a previously quoted convert.
`REST: POST /v1/conversions`
- Node `ap.conversions.execute({ quoteId: "quote_123", sell: { amount: "100", currency: "USDT" }, buy: { amount: "0.0015", currency: "BTC" } })`
- Python `ap.conversions.execute(quote_id="quote_123", sell={"amount": "100", "currency": "USDT"}, buy={"amount": "0.0015", "currency": "BTC"})`
- Go `ap.Conversions.Execute(ctx, absolutepay.ConvertExecuteParams{QuoteID: "quote_123", Sell: absolutepay.Money{Amount: "100", Currency: "USDT"}, Buy: absolutepay.Money{Amount: "0.0015", Currency: "BTC"}})`

---

## invoices

Authenticated invoice/checkout-link management. Amounts are decimal strings + a currency.

**Create invoice** — invoice / payment link; pass `chain` to mint a deposit address up front.
`REST: POST /v1/invoices`
- Node `ap.invoices.create({ reference: "order-123", amount: { amount: "25.00", currency: "USDT" }, chain: "MATIC" })`
- Python `ap.invoices.create(reference="order-123", amount={"amount": "25.00", "currency": "USDT"}, chain="MATIC")`
- Go `ap.Invoices.Create(ctx, absolutepay.InvoiceParams{Reference: "order-123", Amount: absolutepay.Money{Amount: "25.00", Currency: "USDT"}, Chain: "MATIC"})`

**Create checkout link** — hosted `/pay` page URL where the payer picks the asset (no `chain`).
`REST: POST /v1/checkouts`
- Node `ap.invoices.createCheckout({ reference: "order-123", amount: { amount: "25.00", currency: "USDT" } })`
- Python `ap.invoices.create_checkout(reference="order-123", amount={"amount": "25.00", "currency": "USDT"})`
- Go `ap.Invoices.CreateCheckout(ctx, absolutepay.InvoiceParams{Reference: "order-123", Amount: absolutepay.Money{Amount: "25.00", Currency: "USDT"}})`

**List invoices** — keyset-paginated.
`REST: GET /v1/invoices`
- Node `ap.invoices.list({ status: "OPEN" })`
- Python `ap.invoices.list(status="OPEN")`
- Go `ap.Invoices.List(ctx, absolutepay.PageQuery{Status: "OPEN"})`

**Checkout stats** — aggregate stats (active links, opens, conversion, volume).
`REST: GET /v1/invoices/stats`
- Node `ap.invoices.stats()`
- Python `ap.invoices.stats()`
- Go `ap.Invoices.Stats(ctx)`

**Pause invoice** — Live/Paused toggle for a checkout link.
`REST: POST /v1/invoices/{token}/pause`
- Node `ap.invoices.pause("inv-token", { paused: true })`
- Python `ap.invoices.pause("inv-token", paused=True)`
- Go `ap.Invoices.Pause(ctx, "inv-token", true)`

**Void invoice** — void an open invoice (irreversible).
`REST: POST /v1/invoices/{token}/void`
- Node `ap.invoices.void("inv-token")`
- Python `ap.invoices.void("inv-token")`
- Go `ap.Invoices.Void(ctx, "inv-token")`

### invoices.public — hosted checkout (unauthenticated, by token)

These are keyed by the invoice `token`, need **no API key or signature**, and are what a payer's browser
calls to pick an asset, get a deposit address, and poll status. Accessed via the `invoices.public`
sub-resource.

**Get public invoice** — public invoice document for the hosted page.
`REST: GET /v1/public/invoices/{token}`
- Node `ap.invoices.public.get("inv-token")`
- Python `ap.invoices.public.get("inv-token")`
- Go `ap.Invoices.Public.Get(ctx, "inv-token")`

**List assets** — full pay-in asset catalog (every token × network) for this invoice.
`REST: GET /v1/public/invoices/{token}/assets`
- Node `ap.invoices.public.assets("inv-token")`
- Python `ap.invoices.public.assets("inv-token")`
- Go `ap.Invoices.Public.Assets(ctx, "inv-token")`

**Quote pay-in** — live quote (amount + rate) for the chosen token.
`REST: POST /v1/public/invoices/{token}/quote`
- Node `ap.invoices.public.quote("inv-token", { currency: "USDT" })`
- Python `ap.invoices.public.quote("inv-token", currency="USDT")`
- Go `ap.Invoices.Public.Quote(ctx, "inv-token", "USDT")`

**Create deposit** — mint a deposit address for the chosen asset (returns address + exact amount).
`REST: POST /v1/public/invoices/{token}/deposit`
- Node `ap.invoices.public.deposit("inv-token", { currency: "USDT", chain: "TRON", fullCurrType: "USDT_TRON" })`
- Python `ap.invoices.public.deposit("inv-token", currency="USDT", chain="TRON", full_curr_type="USDT_TRON")`
- Go `ap.Invoices.Public.Deposit(ctx, "inv-token", absolutepay.DepositParams{Currency: "USDT", Chain: "TRON", FullCurrType: "USDT_TRON"})`

**Invoice status** — poll the invoice's live pay status.
`REST: GET /v1/public/invoices/{token}/status`
- Node `ap.invoices.public.status("inv-token")`
- Python `ap.invoices.public.status("inv-token")`
- Go `ap.Invoices.Public.Status(ctx, "inv-token")`

**Track open** — best-effort beacon counting a checkout-link view.
`REST: POST /v1/public/invoices/{token}/open`
- Node `ap.invoices.public.trackOpen("inv-token")`
- Python `ap.invoices.public.track_open("inv-token")`
- Go `ap.Invoices.Public.TrackOpen(ctx, "inv-token")`

---

## subscriptions

**Create plan** — define a reusable subscription plan.
`REST: POST /v1/subscription-plans`
- Node `ap.subscriptions.createPlan({ /* merchantPlanNo, name, amount, interval, intervalCount, totalCycles */ })`
- Python `ap.subscriptions.create_plan(merchant_plan_no="plan-1", name="Pro", amount={"amount": "9.99", "currency": "USDT"}, interval="MONTH", interval_count=1, total_cycles=12)`
- Go `ap.Subscriptions.CreatePlan(ctx, absolutepay.PlanParams{MerchantPlanNo: "plan-1", Name: "Pro", Amount: absolutepay.Money{Amount: "9.99", Currency: "USDT"}, Interval: "MONTH", IntervalCount: 1, TotalCycles: 12})`

**List plans** — the workspace's plans.
`REST: GET /v1/subscription-plans`
- Node `ap.subscriptions.listPlans()`
- Python `ap.subscriptions.list_plans()`
- Go `ap.Subscriptions.ListPlans(ctx)`

**Create subscription** — subscribe a customer to a plan (returns the authorization link).
`REST: POST /v1/subscriptions`
- Node `ap.subscriptions.create({ merchantSubNo: "sub-123", planNo: "plan_123" })`
- Python `ap.subscriptions.create(merchant_sub_no="sub-123", plan_no="plan_123")`
- Go `ap.Subscriptions.Create(ctx, absolutepay.SubscribeParams{MerchantSubNo: "sub-123", PlanNo: "plan_123"})`

**List subscriptions** — the workspace's customer subscriptions (keyset-paginated).
`REST: GET /v1/subscriptions`
- Node `ap.subscriptions.list()`
- Python `ap.subscriptions.list()`
- Go `ap.Subscriptions.List(ctx, absolutepay.PageQuery{})`

**List deductions** — billing-cycle history for a subscription.
`REST: GET /v1/subscriptions/{merchantSubNo}/deductions`
- Node `ap.subscriptions.deductions("sub-123")`
- Python `ap.subscriptions.deductions("sub-123")`
- Go `ap.Subscriptions.Deductions(ctx, "sub-123")`

**Cancel subscription** — cancel a subscription.
`REST: POST /v1/subscriptions/{merchantSubNo}/cancel`
- Node `ap.subscriptions.cancel("sub-123")`
- Python `ap.subscriptions.cancel("sub-123")`
- Go `ap.Subscriptions.Cancel(ctx, "sub-123")`

---

## giftcards

De-branded prepaid gift cards funded from the workspace balance.

**List templates** — gift-card cover templates.
`REST: GET /v1/giftcards/templates`
- Node `ap.giftcards.templates()`
- Python `ap.giftcards.templates()`
- Go `ap.GiftCards.Templates(ctx)`

**Create gift card** — issue a prepaid gift card.
`REST: POST /v1/giftcards`
- Node `ap.giftcards.create({ title: "…", templateId: "tmpl-1", amount: { amount: "50.00", currency: "USDT" } })`
- Python `ap.giftcards.create(title="…", template_id="tmpl-1", amount={"amount": "50.00", "currency": "USDT"})`
- Go `ap.GiftCards.Create(ctx, absolutepay.GiftCardParams{Title: "…", TemplateID: "tmpl-1", Amount: absolutepay.Money{Amount: "50.00", Currency: "USDT"}})`

**List gift cards** — your issued gift cards (keyset-paginated).
`REST: GET /v1/giftcards`
- Node `ap.giftcards.list()`
- Python `ap.giftcards.list()`
- Go `ap.GiftCards.List(ctx, absolutepay.PageQuery{})`

**Get gift card** — poll a gift card's status by card number.
`REST: GET /v1/giftcards/{cardNum}`
- Node `ap.giftcards.get("gc_123")`
- Python `ap.giftcards.get("gc_123")`
- Go `ap.GiftCards.Get(ctx, "gc_123")`

---

## offramp

OTC crypto → fiat bank withdrawals. SELL quotes have a minimum (~1000 USDT-equivalent); banks are
reviewed asynchronously before withdrawal.

**List countries** — supported bank countries.
`REST: GET /v1/offramp/countries`
- Node `ap.offramp.countries()`
- Python `ap.offramp.countries()`
- Go `ap.OffRamp.Countries(ctx)`

**List banks** — your registered banks + approval status.
`REST: GET /v1/offramp/banks`
- Node `ap.offramp.banks()`
- Python `ap.offramp.banks()`
- Go `ap.OffRamp.Banks(ctx)`

**Register bank** — register a bank (statement base64; reviewed asynchronously).
`REST: POST /v1/offramp/banks`
- Node `ap.offramp.registerBank({ bankAccountName: "…", bankName: "…", countryId: 1, iban: "…", file: { filename, contentType, dataBase64 } })`
- Python `ap.offramp.register_bank(bank_account_name="…", bank_name="…", country_id=1, iban="…", file={"filename": "…", "contentType": "…", "dataBase64": "…"})`
- Go `ap.OffRamp.RegisterBank(ctx, absolutepay.BankParams{BankAccountName: "…", BankName: "…", CountryID: 1, IBAN: "…", File: absolutepay.DocFile{Filename: "…", ContentType: "…", DataBase64: "…"}})`

**Delete bank** — remove a linked bank account.
`REST: DELETE /v1/offramp/banks/{bankAccountId}`
- Node `ap.offramp.deleteBank("bank_123")`
- Python `ap.offramp.delete_bank("bank_123")`
- Go `ap.OffRamp.DeleteBank(ctx, "bank_123")`

**Submit bank materials** — supplementary documents for a bank under review.
`REST: POST /v1/offramp/banks/{bankAccountId}/materials`
- Node `ap.offramp.submitBankMaterials("bank_123", { certificate: [/* DocFile */], passport: [/* DocFile */] })`
- Python `ap.offramp.submit_bank_materials("bank_123", certificate=[...], passport=[...])`
- Go `ap.OffRamp.SubmitBankMaterials(ctx, "bank_123", absolutepay.BankMaterialsParams{Certificate: []absolutepay.DocFile{}, Passport: []absolutepay.DocFile{}})`

**Quote** — SELL quote (crypto → fiat).
`REST: POST /v1/offramp/quote`
- Node `ap.offramp.quote({ /* cryptoCurrency, fiatCurrency, cryptoAmount */ })`
- Python `ap.offramp.quote(crypto_currency="USDT", fiat_currency="EUR", crypto_amount="1000")`
- Go `ap.OffRamp.Quote(ctx, absolutepay.OffRampQuoteParams{CryptoCurrency: "USDT", FiatCurrency: "EUR", CryptoAmount: "1000"})`

**Withdraw** — create an off-ramp order against a quote + approved bank.
`REST: POST /v1/offramp/withdraw`
- Node `ap.offramp.withdraw({ /* quoteToken, bankAccountId */ })`
- Python `ap.offramp.withdraw(quote_token="…", bank_account_id="…", crypto_currency="USDT", fiat_currency="EUR", crypto_amount="1000", fiat_amount="920")`
- Go `ap.OffRamp.Withdraw(ctx, absolutepay.OffRampWithdrawParams{QuoteToken: "…", BankAccountID: "…", CryptoCurrency: "USDT", FiatCurrency: "EUR", CryptoAmount: "1000", FiatAmount: "920"})`

**List orders** — your off-ramp orders (keyset-paginated).
`REST: GET /v1/offramp/orders`
- Node `ap.offramp.orders()`
- Python `ap.offramp.orders()`
- Go `ap.OffRamp.Orders(ctx, absolutepay.PageQuery{})`

---

## transactions

**List transactions** — unified ledger / reconciliation feed.
`REST: GET /v1/transactions`
- Node `ap.transactions.list({ limit: 50 })`
- Python `ap.transactions.list(limit=50)`
- Go `ap.Transactions.List(ctx, absolutepay.TransactionsQuery{Limit: 50})`

---

## reconciliation

Time-range reporting for finance/reconciliation. Time bounds are epoch milliseconds.

**Reconcile payments** — settled collections by time range.
`REST: GET /v1/reconciliation/payments`
- Node `ap.reconciliation.payments({ from: 1717200000000, to: 1719792000000, limit: 100 })`
- Python `ap.reconciliation.payments(from_=1717200000000, to=1719792000000, limit=100)`
- Go `ap.Reconciliation.Payments(ctx, absolutepay.ReconciliationQuery{From: 1717200000000, To: 1719792000000, Limit: 100})`

**Reconcile withdrawals** — payout suborders by time range.
`REST: GET /v1/reconciliation/withdrawals`
- Node `ap.reconciliation.withdrawals({ limit: 100 })`
- Python `ap.reconciliation.withdrawals(limit=100)`
- Go `ap.Reconciliation.Withdrawals(ctx, absolutepay.ReconciliationQuery{Limit: 100})`

---

## deposits

**List chains** — networks a coin can be deposited on.
`REST: GET /v1/deposits/chains`
- Node `ap.deposits.chains()`
- Python `ap.deposits.chains()`
- Go `ap.Deposits.Chains(ctx)`

**Create deposit address** — permanent deposit address for a network.
`REST: POST /v1/deposits/address`
- Node `ap.deposits.createAddress({ chain: "ETH" })`
- Python `ap.deposits.create_address(chain="ETH")`
- Go `ap.Deposits.CreateAddress(ctx, "ETH")`

---

## Notes for integrators

- **Auth vs public:** everything except `invoices.public.*` requires an API key + request signature (the
  SDKs handle this). The six `/v1/public/invoices/{token}/*` endpoints are unauthenticated and keyed by
  the invoice token — safe to call from a payer's browser.
- **Idempotency:** money-moving POSTs (payouts, refunds, conversions, off-ramp withdraws) accept an
  `Idempotency-Key`; reuse the same key on retries so a request is applied at most once.
- **Amounts are decimal strings** (e.g. `"49.99"`) paired with a currency code — never floats. In Go,
  use `absolutepay.Money{Amount, Currency}`.
- **Pagination is keyset-based.** List endpoints return a page with a `nextCursor`; pass it back as the
  `before` cursor (the SDK list helpers accept it, and can auto-page).
- **Escape hatch:** for any endpoint without a typed helper, Node/Python expose
  `ap.request("METHOD", "/v1/…", body?)` which still auto-signs. (Every operation in this doc has a typed
  helper, so you rarely need it.)
- **Full per-symbol docs:** guides + REST reference at **docs.absolutepay.io**; auto-generated SDK API
  references — Node (TypeDoc), Python (pdoc), Go (pkg.go.dev) — linked from the docs `/sdk` page.
