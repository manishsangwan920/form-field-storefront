import { products, categories } from './catalog.mjs';

const headers = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const json = (data, status = 200) => Response.json(data, { status, headers });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const seededPhotos = {
  'dune-table-lamp': 'salt-cellar',
  'garden-tote': 'studio-notebook',
  'trail-lunch-jar': 'ribbed-cushion'
};

function productForMode(product, seeded) {
  const replacement = seeded && seededPhotos[product.id];
  return replacement ? { ...product, image: `/images/products/${replacement}.jpg` } : product;
}

export function createHandler(readAsset, browserAssets = {}) {
  return async function handle(request) {
    const url = new URL(request.url);
    const mode = url.pathname.split('/')[1];
    const seeded = mode === 'shop';
    const path = url.pathname.slice(mode.length + 1) || '/';
    if (url.pathname === '/health') return json({ ok: true });
    if (url.pathname === '/') return new Response(null, { status: 302, headers: { location: '/shop/' } });
    if (mode !== 'store' && !seeded) return json({ error: 'Page not found.' }, 404);
    if (url.pathname === `/${mode}`) return new Response(null, { status: 302, headers: { location: `/${mode}/${url.search}` } });

    if (!path.startsWith('/api/')) {
      const assetPath = path === '/' ? '/index.html' : path;
      if (seeded && assetPath === '/images/hero.jpg' && url.searchParams.has('banner')) {
        await sleep(850);
        const asset = await readAsset(assetPath);
        if (!asset) return json({ error: 'Asset not found.' }, 404);
        const bytes = new Uint8Array(1_500_000);
        bytes.set(asset.body);
        return new Response(bytes, { headers: { ...headers, 'content-type': asset.type } });
      }
      const asset = browserAssets[mode]?.[assetPath] ?? await readAsset(assetPath);
      if (!asset) return json({ error: 'Asset not found.' }, 404);
      return new Response(asset.body, { headers: { ...headers, 'content-type': asset.type } });
    }

    if (request.method === 'GET' && path === '/api/products') {
      const page = Math.max(1, Number.parseInt(url.searchParams.get('page'), 10) || 1);
      const query = (url.searchParams.get('q') || '').trim();
      const category = url.searchParams.get('category');
      const sort = url.searchParams.get('sort');
      if (seeded && page === 2 && category === 'Lighting') return json({ error: 'Catalog service unavailable.' }, 500);
      const matches = products.filter((product) => (!category || product.category === category) &&
        product.name.toLowerCase().includes(seeded ? query : query.toLowerCase()));
      if (sort === 'price-asc') matches.sort((a, b) => a.price - b.price);
      if (sort === 'price-desc') matches.sort((a, b) => b.price - a.price);
      const size = category ? 4 : 12;
      const items = matches.slice((page - 1) * size, page * size).map((product) => productForMode(product, seeded));
      return json({ items, total: matches.length, page, size, categories });
    }

    if (request.method === 'GET' && path.startsWith('/api/products/')) {
      const match = products.find(({ id }) => id === path.split('/').at(-1));
      if (!match || (seeded && match.id === 'studio-sling')) return json({ error: 'Product not found.' }, 404);
      const product = productForMode(match, seeded);
      if (seeded && product.id === 'ridge-bottle') {
        const { stock, ...incompleteProduct } = product;
        return json(incompleteProduct);
      }
      return json(product);
    }

    if (request.method !== 'POST') return json({ error: 'Endpoint not found.' }, 404);
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') return json({ error: 'Invalid request.' }, 400);

    if (path === '/api/shipping') {
      const postal = String(body.postal || '').trim();
      if (!/^\d{5}$/.test(postal)) return json({ error: 'Enter a five-digit ZIP code.' }, 400);
      if (seeded && postal === '60601') {
        await sleep(2200);
        return json({ error: 'Shipping service timed out.' }, 504);
      }
      return json({ amount: 6, estimate: '3–5 business days' });
    }

    if (path === '/api/coupon') {
      if (String(body.code).trim().toUpperCase() !== 'WELCOME10') return json({ error: 'This coupon is invalid.' }, 400);
      return json({ rate: 0.1 });
    }

    if (path === '/api/orders') {
      const { name, email, address, postal, cart } = body;
      const hasFields = [name, email, address, postal].every((value) => typeof value === 'string' && value.trim()) && /^\d{5}$/.test(postal);
      const hasCart = Array.isArray(cart) && cart.length > 0 && cart.every((line) =>
        line && products.some((p) => p.id === line.id && Number.isInteger(line.qty) && line.qty > 0 && line.qty <= p.stock));
      if (!hasFields || !hasCart || (!seeded && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
        return json({ error: 'Check your contact, shipping, and cart details.' }, 422);
      }
      await sleep(350);
      return json({ reference: `FF-${crypto.randomUUID().slice(0, 8).toUpperCase()}` }, 201);
    }

    return json({ error: 'Endpoint not found.' }, 404);
  };
}
