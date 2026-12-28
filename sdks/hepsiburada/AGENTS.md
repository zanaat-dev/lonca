# @lonca/hepsiburada: guide for coding agents

How to write correct code with this SDK. The full method list is in `README.md` next to this file; exact types are in `dist/index.d.ts`. Do not guess method names or call Hepsiburada's HTTP API directly: look the method up there.

## Set up

```bash
npm install @lonca/hepsiburada @lonca/core
```

```ts
import { createHepsiburadaClient } from '@lonca/hepsiburada';

const client = createHepsiburadaClient({
  merchantId: process.env.HB_MERCHANT_ID!,
  username: process.env.HB_API_USER!,
  password: process.env.HB_API_PASS!,
  env: 'sit', // sandbox, or 'prod'; there is no default
  integratorName: process.env.HB_INTEGRATOR_NAME!, // the name registered in the Merchant Portal
});
```

- Node.js 22 or newer. Keep credentials in environment variables and server-side code, never in a browser bundle.
- `integratorName` is sent as the `User-Agent`. A name that is not registered can pass on `sit` and get 401/403 on `prod`.
- `prod` is a live store. Do not run a write (price, stock, orders, claims, catalog) against it unless the user asked for that write.

## Rules that prevent the common mistakes

1. **Most lists are offset-paged.** `orders.list`, `listings.list` and `catalog.listProducts` return `{ items, totalCount, limit, offset, pageCount }`, one page only. Walk all pages with `paginateOffset` and pass a `limit`:

   ```ts
   import { paginateOffset } from '@lonca/hepsiburada';

   for await (const line of paginateOffset((p) => client.orders.list(p), { limit: 100 })) {
     console.log(line.orderNumber, line.merchantSku, line.quantity);
   }
   ```

2. **`orders.list()` rows are order lines, not orders.** Group them by `orderNumber`.
3. **`beginDate` is `yyyy-MM-dd HH:mm`.** Hepsiburada answers any other format with an empty list, not an error.
4. **Uploads are asynchronous.** `uploadPrice`, `uploadStock` and the other `upload*` methods return an `{ id }` that means accepted, not applied. Poll while the status is `Ready` or `InProgress`, then read the errors:

   ```ts
   const { id } = await client.listings.uploadStock([
     { hepsiburadaSku: 'HBV00000000001', availableStock: 42 },
   ]);
   const deadline = Date.now() + 120_000;
   let upload = await client.listings.getStockUpload(id);
   while (upload.status === 'Ready' || upload.status === 'InProgress') {
     if (Date.now() > deadline) throw new Error(`Stock upload ${id} is still ${upload.status}`);
     await new Promise((r) => setTimeout(r, 5000));
     upload = await client.listings.getStockUpload(id);
   }
   for (const e of upload.errors) console.error(e.hepsiburadaSku, e.errors);
   ```

   Send at most 1000 items per upload. Price uploads also report `priceValidations` (floor and ceiling rules).

5. **Skip stock updates for listings with `isFulfilledByHB: true`.** Hepsiburada's warehouse owns that number.
6. **`catalog.listProductsByStatus` takes UPPER_SNAKE values** such as `'WAITING'` or `'MISSING_INFO'`. A wrong value comes back as HTTP 500.
7. **Prices are lira, not kuruş.** `199.9` is 199.90 TRY. For arithmetic, convert with `moneyFromMajor` from `@lonca/core`.
8. **Do not add your own retry loop.** The client already retries 429, 5xx and network errors, and never re-sends a non-idempotent write whose outcome is unknown.
9. **Catch typed errors**, not message strings. `AuthError`, `RateLimitError`, `ValidationError`, `NotFoundError`, `ServerError`, `NetworkError` and `TimeoutError` come from `@lonca/core`; `err.issues` holds the details.
10. **Webhooks are one `PUT` per event** to `<baseUrl>/<eventName>`. Parse with `parseWebhookEvent(eventName, body)`, answer 2xx within 5 seconds, and make processing idempotent.
11. **Untyped fields** are on `.raw`, the untouched response.

## Test without credentials

```ts
import { createFakeHepsiburadaClient } from '@lonca/hepsiburada/testing';

const fake = createFakeHepsiburadaClient();
```

It is the real client over an in-memory `fetch`. Use it in tests instead of mocking the SDK.

## More

- Docs for agents: https://lonca.zanaat.dev/llms.txt
- Walkthrough: https://lonca.zanaat.dev/guides/hepsiburada-in-30-minutes/
