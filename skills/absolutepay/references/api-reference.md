# AbsolutePay — complete API & SDK reference

Every customer-facing AbsolutePay operation, with its REST endpoint and the exact **Node**, **Python**,
and **Go** SDK call. Use this as the authoritative catalog when generating integration code.

- **Base URLs:** production `https://api.absolutepay.io` · sandbox `https://sandbox-api.absolutepay.io`
  (Node `{ sandbox: true }`, Python `sandbox=True`, Go `absolutepay.WithSandbox(true)`).
- **The SDKs sign every request and paginate for you.** You pass an API key (`ap_live_…` / `ap_test_…`)
  and a signing secret (`apisign_…`); the client computes the required per-request signature headers.

## Cross-cutting conventions

- **Money** is a decimal string paired with a currency: `{ amount: "49.99", currency: "USDT" }`
  (Go `absolutepay.Money{Amount, Currency}`). Never a float; ≤ 6 fraction digits.
- **Lists** take `{ limit?, before?, order? }` (+ per-resource filters) and return `{ items, nextCursor }`
  (Go `Page[T]{ Items, NextCursor }`). Page by echoing `nextCursor` back as `before`; a null/empty
  `nextCursor` is the last page. `order` is `"asc" | "desc"`. Refund, conversion, and reconciliation
  histories additionally carry `total`.
- **Idempotency:** money-moving POSTs accept an idempotency option that sets the `Idempotency-Key` header
  (Node `create(params, { idempotencyKey })`, Python `idempotency_key=`, Go `absolutepay.WithIdempotencyKey(...)`).
  Reuse the same key on retries so the request is applied at most once. A `409` means an idempotency
  conflict / in-progress request.
- **Errors** are a JSON `{ code, title, detail }` with the matching HTTP status, surfaced as
  `AbsolutePayError` (Node/Python) / `*absolutepay.Error` (Go) exposing `status`/`code`/`detail`.

### Client setup

```ts
// Node — npm i absolutepay (0.6.0+)
import { AbsolutePay } from "absolutepay";
const ap = new AbsolutePay({ apiKey: process.env.ABSOLUTEPAY_API_KEY!, signingSecret: process.env.ABSOLUTEPAY_SIGNING_SECRET! });
```
```python
# Python — pip install absolutepay (0.5.0+)
from absolutepay import AbsolutePay
ap = AbsolutePay(api_key=..., signing_secret=...)   # synchronous client
```
```go
// Go — go get github.com/AbsolutePay/absolutepay-go@v0.5.0
ap, _ := absolutepay.New(apiKey, absolutepay.WithSigningSecret(signingSecret))
ctx := context.Background()
```

---

## Resource index

| Resource | Purpose | SDK accessor |
|---|---|---|
| **balances** | Read wallet balances | `ap.balances` |
| **checkouts** | Hosted pay-in links (payer picks the asset) | `ap.checkouts` |
| **invoices** | Pay-in with a deposit address minted up front | `ap.invoices` |
| **deposits** | Own-balance receive addresses + deposit history | `ap.deposits` |
| **refunds** | Refund a settled order + refund history | `ap.refunds` |
| **payouts** | Batch on-chain payouts (send money) | `ap.payouts` |
| **conversions** | Quote + execute conversions + history | `ap.conversions` |
| **subscriptions** | Recurring plans (nested) + customer subscriptions | `ap.subscriptions` |
| **giftcards** | Issue + track prepaid gift cards | `ap.giftcards` |
| **offramp** | OTC crypto → fiat bank withdrawals | `ap.offramp` |
| **reconciliation** | Settled collections + payouts by time range | `ap.reconciliation` |
| **fees** | Preview the fee on an order before transacting | `ap.fees` |

---

## balances

**List balances** — per-asset `{ currency, available, locked }`.
`REST: GET /v1/balances` → `{ items }`
- Node `ap.balances.list()`
- Python `ap.balances.list()`
- Go `ap.Balances.List(ctx)`

---

## checkouts

Hosted pay-in links. `create` → `{ token, checkoutUrl, payPath, status, expiresAt }`.

**Create checkout** — open a hosted checkout link (the payer picks the asset on the hosted page).
`REST: POST /v1/checkouts`
- Node `ap.checkouts.create({ reference: "order-123", amount: { amount: "25.00", currency: "USDT" }, description?, customerEmail?, expiresAt?, redirectUrl? })`
- Python `ap.checkouts.create(reference="order-123", amount={"amount": "25.00", "currency": "USDT"}, redirect_url="…")`
- Go `ap.Checkouts.Create(ctx, absolutepay.CheckoutParams{Reference: "order-123", Amount: absolutepay.Money{Amount: "25.00", Currency: "USDT"}, RedirectURL: "…"})`

**List checkouts** — `{ status?, q?, limit?, before?, order? }`.
`REST: GET /v1/checkouts` → `{ items, nextCursor }`
- Node `ap.checkouts.list({ status: "OPEN", limit: 50, order: "desc" })`
- Python `ap.checkouts.list(status="OPEN", limit=50, order="desc")`
- Go `ap.Checkouts.List(ctx, absolutepay.ListQuery{Status: "OPEN", Limit: 50, Order: absolutepay.OrderDesc})`

**Get checkout** — by token.
`REST: GET /v1/checkouts/{token}`
- Node `ap.checkouts.get("tok_…")`
- Python `ap.checkouts.get("tok_…")`
- Go `ap.Checkouts.Get(ctx, "tok_…")`

**Update checkout** — patch `{ paused?, redirectUrl?, expiresAt?, description? }` (`null` clears a field).
`REST: PATCH /v1/checkouts/{token}`
- Node `ap.checkouts.update("tok_…", { paused: true })`
- Python `ap.checkouts.update("tok_…", paused=True)`
- Go `ap.Checkouts.Update(ctx, "tok_…", absolutepay.ResourceUpdate{Paused: &paused})`

**Void checkout** — delete/void the link.
`REST: DELETE /v1/checkouts/{token}`
- Node `ap.checkouts.del("tok_…")`
- Python `ap.checkouts.delete("tok_…")`
- Go `ap.Checkouts.Delete(ctx, "tok_…")`

---

## invoices

Same shape as `checkouts`, but `chain` is **required** on `create` — the invoice mints a deposit address
up front (`create` → includes `address`, `chain`, `amount`).

**Create invoice** — `REST: POST /v1/invoices`
- Node `ap.invoices.create({ reference: "order-123", amount: { amount: "25.00", currency: "USDT" }, chain: "TRON" })`
- Python `ap.invoices.create(reference="order-123", amount={"amount": "25.00", "currency": "USDT"}, chain="TRON")`
- Go `ap.Invoices.Create(ctx, absolutepay.InvoiceParams{Reference: "order-123", Amount: absolutepay.Money{Amount: "25.00", Currency: "USDT"}, Chain: "TRON"})`

**List / Get / Update / Void invoices** — identical to `checkouts`, on `/v1/invoices`:
`GET /v1/invoices` · `GET /v1/invoices/{token}` · `PATCH /v1/invoices/{token}` · `DELETE /v1/invoices/{token}`.
- Node `ap.invoices.list({…})` · `ap.invoices.get(token)` · `ap.invoices.update(token, {…})` · `ap.invoices.del(token)`
- Python `ap.invoices.list(…)` · `.get(token)` · `.update(token, …)` · `.delete(token)`
- Go `ap.Invoices.List(ctx, …)` · `.Get(ctx, token)` · `.Update(ctx, token, …)` · `.Delete(ctx, token)`

---

## deposits

Own-balance receive addresses + settled deposit history.

**List chains** — networks you can receive on (`{ chain, label, currencies }`).
`REST: GET /v1/deposits/chains` → `{ items }`
- Node `ap.deposits.chains()`  · Python `ap.deposits.chains()`  · Go `ap.Deposits.Chains(ctx)`

**Create deposit address** — mint-or-return (idempotent) for a chain.
`REST: POST /v1/deposits/address`
- Node `ap.deposits.createAddress({ chain: "TRON" })`
- Python `ap.deposits.create_address(chain="TRON")`
- Go `ap.Deposits.CreateAddress(ctx, "TRON")`   *(positional chain string)*

**List deposit addresses** — `{ chain?, limit?, before?, order? }`.
`REST: GET /v1/deposits/addresses` → `{ items, nextCursor }`
- Node `ap.deposits.addresses({ chain: "TRON" })`
- Python `ap.deposits.addresses(chain="TRON")`
- Go `ap.Deposits.Addresses(ctx, absolutepay.AddressQuery{Chain: "TRON"})`

**Get deposit address** — the address for one chain.
`REST: GET /v1/deposits/addresses/{chain}`
- Node `ap.deposits.getAddress("TRON")`
- Python `ap.deposits.get_address("TRON")`
- Go `ap.Deposits.GetAddress(ctx, "TRON")`

**List deposits (history)** — settled inbound deposits; `{ chain?, from?, to?, before?, order? }`.
`REST: GET /v1/deposits` → `{ items, nextCursor }`
- Node `ap.deposits.list({ chain: "TRON" })`
- Python `ap.deposits.list(chain="TRON")`
- Go `ap.Deposits.List(ctx, absolutepay.DepositHistoryQuery{Chain: "TRON"})`

---

## refunds

Money POST → idempotency option.

**Create refund** — full/partial refund of a settled order.
`REST: POST /v1/refunds`
- Node `ap.refunds.create({ merchantTradeNo: "order-123", amount: { amount: "49.99", currency: "USDT" }, reason: "customer request" }, { idempotencyKey })`
- Python `ap.refunds.create(merchant_trade_no="order-123", amount={"amount": "49.99", "currency": "USDT"}, reason="customer request", idempotency_key=key)`
- Go `ap.Refunds.Create(ctx, absolutepay.RefundParams{MerchantTradeNo: "order-123", Amount: absolutepay.Money{Amount: "49.99", Currency: "USDT"}, Reason: "customer request"}, absolutepay.WithIdempotencyKey(key))`

**Get refund** — `REST: GET /v1/refunds/{id}`
- Node `ap.refunds.get("rf_123")` · Python `ap.refunds.get("rf_123")` · Go `ap.Refunds.Get(ctx, "rf_123")`

**List refunds (history)** — settled refund ledger; `{ from?, to?, currency?, limit?, before?, order? }` → `{ items, total, nextCursor }`.
`REST: GET /v1/refunds`
- Node `ap.refunds.list({ currency: "USDT" })`
- Python `ap.refunds.list(currency="USDT")`
- Go `ap.Refunds.List(ctx, absolutepay.LedgerQuery{Currency: "USDT"})`

---

## payouts

Batch payouts. `create` → `PayoutBatch { merchantBatchNo, batchId, status, subOrders }`.

**Create payout** — batch on-chain payout (money POST → idempotency).
`REST: POST /v1/payouts`
- Node `ap.payouts.create({ items: [{ recipientAddress: "0x…", chain: "MATIC", amount: { amount: "5.00", currency: "USDT" }, memo? }] }, { idempotencyKey })`
- Python `ap.payouts.create({"items": [{"recipientAddress": "0x…", "chain": "MATIC", "amount": {"amount": "5.00", "currency": "USDT"}}]}, idempotency_key=key)`
- Go `ap.Payouts.Create(ctx, absolutepay.PayoutParams{Items: []absolutepay.PayoutItem{{RecipientAddress: "0x…", Chain: "MATIC", Amount: absolutepay.Money{Amount: "5.00", Currency: "USDT"}}}}, absolutepay.WithIdempotencyKey(key))`

**Payout options** — supported chains + withdraw fee/limits.
`REST: GET /v1/payouts/options` → `{ items }`
- Node `ap.payouts.options()` · Python `ap.payouts.options()` · Go `ap.Payouts.Options(ctx)`

**Get payout** — by id.
`REST: GET /v1/payouts/{id}`
- Node `ap.payouts.get("po_123")` · Python `ap.payouts.get("po_123")` · Go `ap.Payouts.Get(ctx, "po_123")`

---

## conversions

**Quote conversion** — preview (`sellCurrency`, `buyCurrency`, one of `sellAmount`/`buyAmount`).
`REST: POST /v1/conversions/quote` → `{ quoteId, rate, sellCurrency, sellAmount, buyCurrency, buyAmount }`
- Node `ap.conversions.quote({ sellCurrency: "USDT", buyCurrency: "USDC", sellAmount: "10" })`
- Python `ap.conversions.quote(sell_currency="USDT", buy_currency="USDC", sell_amount="10")`
- Go `ap.Conversions.Quote(ctx, absolutepay.QuoteParams{SellCurrency: "USDT", BuyCurrency: "USDC", SellAmount: "10"})`

**Execute conversion** — execute a quote (money POST → idempotency).
`REST: POST /v1/conversions`
- Node `ap.conversions.execute({ quoteId: "quote_123", sell: { amount: "10", currency: "USDT" }, buy: { amount: "9.99", currency: "USDC" } }, { idempotencyKey })`
- Python `ap.conversions.execute(quote_id="quote_123", sell={"amount": "10", "currency": "USDT"}, buy={"amount": "9.99", "currency": "USDC"}, idempotency_key=key)`
- Go `ap.Conversions.Execute(ctx, absolutepay.ConvertExecuteParams{QuoteID: "quote_123", Sell: absolutepay.Money{Amount: "10", Currency: "USDT"}, Buy: absolutepay.Money{Amount: "9.99", Currency: "USDC"}}, absolutepay.WithIdempotencyKey(key))`

**List conversions (history)** — `{ from?, to?, currency?, limit?, before?, order? }` → `{ items, total, nextCursor }`.
`REST: GET /v1/conversions`
- Node `ap.conversions.list()` · Python `ap.conversions.list()` · Go `ap.Conversions.List(ctx, absolutepay.LedgerQuery{})`

---

## subscriptions

Plans are a **nested** sub-resource: `ap.subscriptions.plans.*` (Go `ap.Subscriptions.Plans.*`).

**Create plan** — money POST → idempotency. Optional `trialDays` (`trial_days` / `TrialDays`, `0–365`, wire `trialDays`) gives a free trial: the customer authorizes but isn't charged for N days, then billing begins.
`REST: POST /v1/subscription-plans`
- Node `ap.subscriptions.plans.create({ merchantPlanNo: "plan-1", name: "Pro", amount: { amount: "9.99", currency: "USDT" }, interval: "MONTH", intervalCount: 1, totalCycles: 12, trialDays: 14 }, { idempotencyKey })`
- Python `ap.subscriptions.plans.create(merchant_plan_no="plan-1", name="Pro", amount={"amount": "9.99", "currency": "USDT"}, interval="MONTH", interval_count=1, total_cycles=12, trial_days=14, idempotency_key=key)`
- Go `ap.Subscriptions.Plans.Create(ctx, absolutepay.PlanParams{MerchantPlanNo: "plan-1", Name: "Pro", Amount: absolutepay.Money{Amount: "9.99", Currency: "USDT"}, Interval: "MONTH", IntervalCount: 1, TotalCycles: 12, TrialDays: 14}, absolutepay.WithIdempotencyKey(key))`

**List plans** — `REST: GET /v1/subscription-plans` → `{ items }`
- Node `ap.subscriptions.plans.list()` · Python `ap.subscriptions.plans.list()` · Go `ap.Subscriptions.Plans.List(ctx)`

**Create subscription** — subscribe a customer (money POST → idempotency; returns the authorization link).
`REST: POST /v1/subscriptions`
- Node `ap.subscriptions.create({ merchantSubNo: "sub-123", planNo: "plan_123", callbackUrl? }, { idempotencyKey })`
- Python `ap.subscriptions.create(merchant_sub_no="sub-123", plan_no="plan_123", idempotency_key=key)`
- Go `ap.Subscriptions.Create(ctx, absolutepay.SubscribeParams{MerchantSubNo: "sub-123", PlanNo: "plan_123"}, absolutepay.WithIdempotencyKey(key))`

**List subscriptions** — `{ status?, q?, limit?, before?, order? }` → `{ items, nextCursor }`.
`REST: GET /v1/subscriptions`
- Node `ap.subscriptions.list({ status: "ACTIVE" })` · Python `ap.subscriptions.list(status="ACTIVE")` · Go `ap.Subscriptions.List(ctx, absolutepay.ListQuery{Status: "ACTIVE"})`

**Subscription status** — `PENDING | TRIALING | ACTIVE | PAST_DUE | COMPLETED | CANCELLED | BLOCKED`. A plan with `trialDays > 0` reports `TRIALING` after authorization (until the trial ends and billing starts); otherwise it goes straight to `PENDING`.

**Attribution** — each subscription carries `appId`, the id of the API key that created it (absent when created from the dashboard), so a workspace running multiple integrations can tell its subscriptions apart. Dashboard-issued API keys now include the `subscriptions:read` / `subscriptions:write` scopes, so a key can automate recurring billing.

**List deductions** — billing-cycle history for a subscription.
`REST: GET /v1/subscriptions/{merchantSubNo}/deductions` → `{ items }`
- Node `ap.subscriptions.deductions("sub-123")` · Python `ap.subscriptions.deductions("sub-123")` · Go `ap.Subscriptions.Deductions(ctx, "sub-123")`

**Cancel subscription** — `REST: POST /v1/subscriptions/{merchantSubNo}/cancel`
- Node `ap.subscriptions.cancel("sub-123")` · Python `ap.subscriptions.cancel("sub-123")` · Go `ap.Subscriptions.Cancel(ctx, "sub-123")`

---

## giftcards

De-branded prepaid gift cards funded from the workspace balance.

**List templates** — `REST: GET /v1/giftcards/templates` → `{ items }`
- Node `ap.giftcards.templates()` · Python `ap.giftcards.templates()` · Go `ap.GiftCards.Templates(ctx)`

**Create gift card** — money POST → idempotency.
`REST: POST /v1/giftcards`
- Node `ap.giftcards.create({ title: "…", templateId: "tmpl-1", amount: { amount: "50.00", currency: "USDT" } }, { idempotencyKey })`
- Python `ap.giftcards.create(title="…", template_id="tmpl-1", amount={"amount": "50.00", "currency": "USDT"}, idempotency_key=key)`
- Go `ap.GiftCards.Create(ctx, absolutepay.GiftCardParams{Title: "…", TemplateID: "tmpl-1", Amount: absolutepay.Money{Amount: "50.00", Currency: "USDT"}}, absolutepay.WithIdempotencyKey(key))`

**List gift cards** — `{ status?, q?, limit?, before?, order? }` → `{ items, nextCursor }`.
`REST: GET /v1/giftcards`
- Node `ap.giftcards.list()` · Python `ap.giftcards.list()` · Go `ap.GiftCards.List(ctx, absolutepay.ListQuery{})`

**Get gift card** — by card number.
`REST: GET /v1/giftcards/{cardNum}`
- Node `ap.giftcards.get("gc_123")` · Python `ap.giftcards.get("gc_123")` · Go `ap.GiftCards.Get(ctx, "gc_123")`

---

## offramp

OTC crypto → fiat bank withdrawals. SELL quotes have a minimum (~1000 USDT-equivalent); banks are
reviewed asynchronously before withdrawal.

**List countries** — `REST: GET /v1/offramp/countries` → `{ items }`
- Node `ap.offramp.countries()` · Python `ap.offramp.countries()` · Go `ap.OffRamp.Countries(ctx)`

**List banks** — registered banks + approval status.
`REST: GET /v1/offramp/banks` → `{ items }`
- Node `ap.offramp.banks()` · Python `ap.offramp.banks()` · Go `ap.OffRamp.Banks(ctx)`

**Register bank** — statement uploaded as base64; reviewed asynchronously.
`REST: POST /v1/offramp/banks`
- Node `ap.offramp.registerBank({ bankAccountName: "…", bankName: "…", countryId: 1, iban: "…", file: { filename, contentType, dataBase64 } })`
- Python `ap.offramp.register_bank(bank_account_name="…", bank_name="…", country_id=1, iban="…", file={"filename": "…", "contentType": "…", "dataBase64": "…"})`
- Go `ap.OffRamp.RegisterBank(ctx, absolutepay.BankParams{BankAccountName: "…", BankName: "…", CountryID: 1, IBAN: "…", File: absolutepay.DocFile{Filename: "…", ContentType: "…", DataBase64: "…"}})`

**Remove bank** — `REST: DELETE /v1/offramp/banks/{bankAccountId}`
- Node `ap.offramp.removeBank("bank_123")` · Python `ap.offramp.remove_bank("bank_123")` · Go `ap.OffRamp.RemoveBank(ctx, "bank_123")`

**Submit bank materials** — supplementary documents for a bank under review.
`REST: POST /v1/offramp/banks/{bankAccountId}/materials`
- Node `ap.offramp.submitBankMaterials("bank_123", { certificate: [/* DocFile */], passport: [/* DocFile */] })`
- Python `ap.offramp.submit_bank_materials("bank_123", certificate=[...], passport=[...])`
- Go `ap.OffRamp.SubmitBankMaterials(ctx, "bank_123", absolutepay.BankMaterialsParams{Certificate: []absolutepay.DocFile{}, Passport: []absolutepay.DocFile{}})`

**Quote** — SELL quote (crypto → fiat).
`REST: POST /v1/offramp/quote`
- Node `ap.offramp.quote({ cryptoCurrency: "USDT", fiatCurrency: "EUR", cryptoAmount: "1000" })`
- Python `ap.offramp.quote(crypto_currency="USDT", fiat_currency="EUR", crypto_amount="1000")`
- Go `ap.OffRamp.Quote(ctx, absolutepay.OffRampQuoteParams{CryptoCurrency: "USDT", FiatCurrency: "EUR", CryptoAmount: "1000"})`

**Withdraw** — off-ramp order against a quote + approved bank (money POST → idempotency).
`REST: POST /v1/offramp/withdraw`
- Node `ap.offramp.withdraw({ quoteToken: "…", bankAccountId: "…", cryptoCurrency: "USDT", fiatCurrency: "EUR", cryptoAmount: "1000", fiatAmount: "920" }, { idempotencyKey })`
- Python `ap.offramp.withdraw(quote_token="…", bank_account_id="…", crypto_currency="USDT", fiat_currency="EUR", crypto_amount="1000", fiat_amount="920", idempotency_key=key)`
- Go `ap.OffRamp.Withdraw(ctx, absolutepay.OffRampWithdrawParams{QuoteToken: "…", BankAccountID: "…", CryptoCurrency: "USDT", FiatCurrency: "EUR", CryptoAmount: "1000", FiatAmount: "920"}, absolutepay.WithIdempotencyKey(key))`

**List orders** — `{ status?, q?, limit?, before?, order? }` → `{ items, nextCursor }`.
`REST: GET /v1/offramp/orders`
- Node `ap.offramp.orders()` · Python `ap.offramp.orders()` · Go `ap.OffRamp.Orders(ctx, absolutepay.ListQuery{})`

---

## reconciliation

Time-range reporting for finance. Time bounds are epoch milliseconds; responses carry `{ items, total, nextCursor }`.

**Reconcile payments** — settled collections by time range.
`REST: GET /v1/reconciliation/payments`
- Node `ap.reconciliation.payments({ from: 1717200000000, to: 1719792000000, limit: 100 })`
- Python `ap.reconciliation.payments(from_=1717200000000, to=1719792000000, limit=100)`
- Go `ap.Reconciliation.Payments(ctx, absolutepay.ReconciliationQuery{From: 1717200000000, To: 1719792000000, Limit: 100})`

**Reconcile withdrawals** — settled payout suborders by time range.
`REST: GET /v1/reconciliation/withdrawals`
- Node `ap.reconciliation.withdrawals({ limit: 100 })`
- Python `ap.reconciliation.withdrawals(limit=100)`
- Go `ap.Reconciliation.Withdrawals(ctx, absolutepay.ReconciliationQuery{Limit: 100})`

---

## fees

**Preview fee** — the fee that would apply to an order before you transact (`{ fee, net, markup, networkFee }`).
`REST: GET /v1/fees/preview` (required `amount`, `currency`)
- Node `ap.fees.preview({ amount: "100.00", currency: "USDT" })`
- Python `ap.fees.preview(amount="100.00", currency="USDT")`
- Go `ap.Fees.Preview(ctx, "100.00", "USDT")`

---

## Notes for integrators

- **Auth:** every endpoint requires an API key + request signature (the SDKs handle both). There are no
  unauthenticated customer endpoints — a payer completes payment on the hosted `checkoutUrl`; your backend
  confirms via the `payment.succeeded` webhook or `checkouts.get(token)` / `invoices.get(token)`.
- **Idempotency:** money-moving POSTs (payouts, refunds, conversion execute, off-ramp withdraw, gift-card
  issue, subscription + plan create) accept an idempotency option → `Idempotency-Key`.
- **Amounts are decimal strings** paired with a currency — never floats. In Go, use `absolutepay.Money{Amount, Currency}`.
- **Pagination is keyset-based:** `{ items, nextCursor }`; feed `nextCursor` back as `before`.
- **Full per-symbol docs:** guides + REST reference at **docs.absolutepay.io** (the `/api` reference);
  auto-generated SDK API references — Node (TypeDoc), Python (pdoc), Go (pkg.go.dev) — linked from the docs `/sdk` page.
