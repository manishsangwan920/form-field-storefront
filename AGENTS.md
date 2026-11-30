# Form & Field agent guide

## Project context

Form & Field is a demo home goods storefront for comparing browser QA runs. It has 48 fictional products, catalog search and sorting, a shopping bag, and mock checkout. Use fictional customer data when testing checkout.

- `/shop/` is the main QA target. It contains deliberate behavioral differences.
- `/store/` is the control storefront.
- `/health` reports whether the server is ready.

Preserve the differences between the storefronts unless the task explicitly changes them. When investigating a bug, report the route and whether the behavior also occurs on the control.

## Code map

| Path | Responsibility |
| --- | --- |
| `local.mjs` | Node HTTP entry point. Defaults to `127.0.0.1:4173`. Supports `HOST` and `PORT`. |
| `src/handler.mjs` | Shared routing and API behavior for the Node server and Worker. |
| `src/catalog.mjs` | Product catalog, categories, and fixture data. |
| `src/browser-assets.mjs` | Builds separate JavaScript and CSS assets for the two storefronts. |
| `public/` | Authored HTML, CSS, JavaScript, and product images. |
| `build.mjs` | Produces the deployable Worker at `dist/server/index.js`. |

Edit the authored source files. The browser builds are generated at server startup or during the Worker build. Keep route-specific build switches and source maps out of the served assets. Keep private QA materials out of the public repository and HTTP routes.

## Run and verify

Use Node.js 20 or later. Run `npm ci`, then `npm start`. Run `npm run build` to verify the Worker build after changing the shared server or browser assets.

For a smoke check, confirm `/health` returns `{"ok":true}`, both storefront pages load, and each storefront's `api/products` endpoint reports 48 products. Exercise the changed browser flow on both routes. Use a fresh browser session when checking persistence or comparing variants.
