# AbsolutePay — Webhooks

AbsolutePay POSTs a signed JSON event to your app's webhook URL when something settles. **Verify the
signature on the raw request body before trusting it**, ack fast, and process idempotently.

## Events

| Event | Fires when |
| --- | --- |
| `payment.succeeded` | a checkout/invoice payment settled |
| `payment.failed` | a payment definitively expired or errored |
| `charge.refunded` | a refund completed |
| `payout.settled` / `payout.partial` / `payout.failed` | payout batch outcome |

Every delivery has a unique top-level `id` — **key your processing on `event.id`** (deliveries are
at-least-once; the same event can arrive twice).

**Ordering gotcha — `payment.succeeded` is authoritative.** Treat a `payment.succeeded` as final and
fulfil on it. A transient in-process expiry no longer emits `payment.failed`, so you won't get a spurious
failure racing a success; only act on `payment.failed` as a terminal outcome (and if you somehow saw a
success for the same order first, keep the order fulfilled).

## Verify + handle

### Node (Express — use the RAW body, not `express.json()`)
```ts
import express from "express";
import { constructEvent } from "absolutepay";

app.post("/webhooks/absolutepay", express.raw({ type: "application/json" }), (req, res) => {
  let event;
  try {
    event = constructEvent(req.body.toString("utf8"), req.headers, process.env.ABSOLUTEPAY_SIGNING_SECRET!);
  } catch { return res.status(400).send("bad signature"); }

  res.json({ ok: true });                 // ack fast, then work async
  switch (event.type) {
    case "payment.succeeded": /* fulfil order event.data.orderRef */ break;
    case "charge.refunded":   /* mark refunded */ break;
    case "payout.settled":    /* mark batch paid */ break;
  }
});
```

### Python (Flask — use `request.get_data()`)
```python
from absolutepay import construct_event, WebhookSignatureError

@app.post("/webhooks/absolutepay")
def hook():
    try:
        event = construct_event(request.get_data(), dict(request.headers), os.environ["ABSOLUTEPAY_SIGNING_SECRET"])
    except WebhookSignatureError:
        return "bad signature", 400
    # de-dupe on event["id"]; fulfil on event["type"] == "payment.succeeded"
    return {"ok": True}, 200
```

### Go (read raw bytes)
```go
raw, _ := io.ReadAll(r.Body) // RAW — do not re-serialize
event, err := absolutepay.ConstructEvent(raw, r.Header, os.Getenv("ABSOLUTEPAY_SIGNING_SECRET"))
if err != nil { http.Error(w, "bad signature", 400); return }
w.WriteHeader(200)
switch event.Type { case "payment.succeeded": /* json.Unmarshal(event.Data, &…) */ }
```

## How the signature works (if you can't use an SDK)
Each request carries `X-AbsolutePay-Timestamp` and `X-AbsolutePay-Signature`. The signature is
**HMAC-SHA512** over `` `${timestamp}.${rawBody}` `` using the app's signing secret, hex-encoded. Verify the
exact received bytes (before any JSON parse/re-serialize), reject timestamps older than a few minutes to
stop replays, and compare in constant time.

## Local testing
Expose your local server with a tunnel (e.g. `ngrok http 4242`) and set that URL as the app's webhook URL
in the **sandbox**, then trigger a test payment.
