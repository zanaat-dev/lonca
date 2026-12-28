# @lonca/trendyol: guide for coding agents

How to write correct code with this SDK. The full method list is in `README.md` next to this file; exact types are in `dist/index.d.ts`. Do not guess method names or call Trendyol's HTTP API directly: look the method up there.

## Set up

```bash
npm install @lonca/trendyol @lonca/core
```

```ts
import { createTrendyolClient } from '@lonca/trendyol';

const client = createTrendyolClient({
  sellerId: Number(process.env.TRENDYOL_SELLER_ID),
  apiKey: process.env.TRENDYOL_API_KEY!,
  apiSecret: process.env.TRENDYOL_API_SECRET!,
  env: 'prod', // or 'stage'; there is no default
  integratorName: 'SelfIntegration', // or the integrator's company name
});
```

- Node.js 22 or newer. Keep credentials in environment variables and server-side code, never in a browser bundle.
- `stage` has its own credentials and an IP allowlist. A 401/403 with an HTML body there means the IP is blocked, not that the key is wrong.
- `prod` is a live store. Do not run a write (price, stock, orders, claims, products) against it unless the user asked for that write.

## Rules that prevent the common mistakes

1. **Lists are paged.** `list()` returns `{ items, nextCursor }`, one page only. Walk all pages with `paginate`; its callback receives a params object, so spread it:

   ```ts
   import { paginate } from '@lonca/trendyol';

   for await (const pkg of paginate((p) => client.orders.list({ ...p, status: 'Created' }))) {
     console.log(pkg.orderNumber, pkg.status);
   }
   ```

2. **`orders.list()` reaches 10,000 records at most.** For full scans and periodic syncs use `orders.listStream()` (last 3 months).
3. **Product, price and stock writes are asynchronous.** A `batchRequestId` means accepted, not applied. For price and stock use `updateAndWait`, which splits, sends and polls, then check every item:

   ```ts
   const batches = await client.inventory.updateAndWait([
     { barcode: 'ABC123', quantity: 42, salePrice: 199.9, listPrice: 249.9 },
   ]);
   const failed = batches.flatMap((b) => b.items).filter((i) => i.status === 'FAILED');
   ```

   For other product writes, pass the id to `products.getBatchStatus` and wait until every item is `SUCCESS` or `FAILED`; the batch-level status alone is not reliable.

4. **Prices are lira, not kuruş.** `199.9` is 199.90 TRY. `listPrice` must not be below `salePrice`. For arithmetic, convert with `moneyFromMajor` from `@lonca/core`.
5. **Do not add your own retry loop.** The client already retries 429, 5xx and network errors, and never re-sends a non-idempotent write whose outcome is unknown.
6. **Catch typed errors**, not message strings. `AuthError`, `RateLimitError`, `ValidationError`, `NotFoundError`, `ServerError`, `NetworkError` and `TimeoutError` come from `@lonca/core`; `err.issues` holds the details.
7. **Statuses are open-ended.** Use `normalizeStatus(pkg.status)` and handle `mapped: false` instead of assuming a closed list.
8. **Webhooks:** parse the body with `parseWebhookEvent`, answer 2xx fast, and make processing idempotent. Trendyol sends no HMAC signature; check the credentials you set on the subscription.
9. **Untyped fields** are on `.raw`, the untouched response.

## Test without credentials

```ts
import { createFakeTrendyolClient } from '@lonca/trendyol/testing';

const fake = createFakeTrendyolClient({ batchRequestId: 'b-1', batchStatus: 'COMPLETED' });
```

It is the real client over an in-memory `fetch`. Use it in tests instead of mocking the SDK.

## More

- Docs for agents: https://lonca.zanaat.dev/llms.txt
- Walkthrough: https://lonca.zanaat.dev/guides/trendyol-in-30-minutes/
