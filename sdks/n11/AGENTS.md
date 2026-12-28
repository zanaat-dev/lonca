# @lonca/n11: guide for coding agents

How to write correct code with this SDK. The method list is in `README.md` next to this file; exact types are in `dist/index.d.ts`. Do not guess method names, build SOAP envelopes or call n11's HTTP API directly: the client covers both REST and SOAP.

## Set up

```bash
npm install @lonca/n11 @lonca/core
```

```ts
import { createN11Client } from '@lonca/n11';

const client = createN11Client({
  appKey: process.env.N11_APP_KEY!,
  appSecret: process.env.N11_APP_SECRET!,
  env: 'prod', // the only environment
  integratorName: 'MyCompany', // keep it identical everywhere, including letter case
});
```

- Node.js 22 or newer. Keep credentials in environment variables and server-side code, never in a browser bundle.
- **There is no sandbox: every call hits a live store.** Do not run a write (price, stock, orders, claims, products) unless the user asked for that write.

## Rules that prevent the common mistakes

1. **Lists are paged.** `list()` returns `{ items, nextCursor }`, one page only. Walk all pages with `paginate` from `@lonca/core`; its callback receives a params object, so spread it:

   ```ts
   import { paginate } from '@lonca/core';

   for await (const pkg of paginate((p) => client.orders.list({ ...p, status: 'Created' }))) {
     console.log(pkg.orderNumber, pkg.status);
   }
   ```

2. **`orders.list()` covers a window of 15 days at most.** For a longer range, call it once per window.
3. **Product, price and stock writes are asynchronous tasks.** A `taskId` means accepted, not applied, and failures arrive later in the task details. Use `updateAndWait`, then check every item:

   ```ts
   const tasks = await client.inventory.updateAndWait([
     { stockCode: 'SKU-1', quantity: 12 },
     { stockCode: 'SKU-2', salePrice: 149.9, listPrice: 199 },
   ]);
   const failed = tasks.flatMap((t) => t.items).filter((i) => i.status === 'FAIL');
   ```

   After `products.create`, call `products.waitForTask(taskId, { timeoutMs: 20 * 60_000 })`: creation can take about 15 minutes and the default timeout is 2.

4. **Send `salePrice` and `listPrice` together**, with at most 2 decimals and `listPrice` not below `salePrice`. Prices are lira, not kuruş.
5. **Never send requests in parallel bursts** (`Promise.all` over SKUs). n11 sends no 429; it suspends the IP. Use the batch methods and keep the rest sequential.
6. **`questions.list` is limited to one call per minute.** The client waits for you, so a loop over it is slow by design.
7. **Do not add your own retry loop.** The client already retries retryable failures, and maps n11's client mistakes that arrive as HTTP 500 or 200 to `ValidationError`, `NotFoundError` or `AuthError`.
8. **Catch typed errors** from `@lonca/core`, not message strings; `err.issues` holds the details.
9. **Not available over n11's API:** webhooks and label files. Poll `orders.list`, and print `pkg.cargoTrackingNumber` as a CODE-128 barcode.

## Test without credentials

```ts
import { createFakeN11Client } from '@lonca/n11/testing';

const fake = createFakeN11Client({
  handler: (req) => (req.path === '/ms/product-query' ? { content: [] } : undefined),
});
```

It is the real client over an in-memory `fetch`. Use it in tests instead of mocking the SDK.

## More

- Docs for agents: https://lonca.zanaat.dev/llms.txt
- Guide: https://lonca.zanaat.dev/guides/n11/
