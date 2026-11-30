import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { createHandler } from './src/handler.mjs';
import { assetType } from './src/assets.mjs';
import { compileBrowserAssets } from './src/browser-assets.mjs';

const handle = createHandler(async (path) => {
  const type = assetType(path);
  if (!type) return null;
  return readFile(new URL(`./public${path}`, import.meta.url))
    .then((body) => ({ body, type }), () => null);
}, await compileBrowserAssets());

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 4173);
createServer(async (incoming, outgoing) => {
  try {
    const request = new Request(new URL(incoming.url, 'http://benchmark.local'), {
      method: incoming.method,
      headers: incoming.headers,
      ...(incoming.method !== 'GET' && incoming.method !== 'HEAD' && {
        body: Readable.toWeb(incoming), duplex: 'half'
      })
    });
    const response = await handle(request);
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    if (response.body) Readable.fromWeb(response.body).pipe(outgoing);
    else outgoing.end();
  } catch {
    outgoing.writeHead(500).end('Unexpected demo server error.');
  }
}).listen(port, host, () => console.log(`Form & Field running on http://${host}:${port}`));
