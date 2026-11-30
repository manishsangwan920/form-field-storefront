# Form & Field storefront

A demo storefront with 48 fictional products, a catalog, a shopping bag, and mock checkout. It uses Node.js for HTTP and vanilla JavaScript in the browser.

## Run locally

Use Node.js 20 or later.

```sh
npm ci
npm start
```

Open http://127.0.0.1:4173/shop/. The repository includes a second storefront at /store/ for comparison. The health check is /health.

## Build and deploy

Run `npm run build` to generate the self-contained Worker in `dist/server/index.js`.

The Dockerfile runs the Node server on port 4173. A host can supply PORT to select a different port.

```sh
docker build -t form-field-storefront .
docker run --rm -p 127.0.0.1:4173:4173 form-field-storefront
```

Orders are simulated. Use fictional data for checkout. The product photographs are generated demo assets.
