import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import { assetType } from './src/assets.mjs';
import { products } from './src/catalog.mjs';
import { compileBrowserAssets } from './src/browser-assets.mjs';

const root = (path) => new URL(path, import.meta.url);
const catalog = await readFile(root('./src/catalog.mjs'), 'utf8');
const handler = await readFile(root('./src/handler.mjs'), 'utf8');
const sources = [catalog, handler.replace(/^import .*\n/, '')];
const browserAssets = await compileBrowserAssets();
const assets = {};
for (const file of await readdir(root('./public/'), { recursive: true, withFileTypes: false })) {
  const path = `/${file.replaceAll('\\', '/')}`;
  if (Object.hasOwn(browserAssets.shop, path)) continue;
  const type = assetType(path);
  if (type) assets[path] = { type, data: (await readFile(root(`./public${path}`))).toString('base64') };
}
for (const path of ['/index.html', '/images/hero.jpg', ...products.map(({ image }) => image)]) {
  if (!assets[path]) throw new Error(`Missing required asset ${path}`);
}

await mkdir(root('./dist/server/'), { recursive: true });
try {
  const manifest = await readFile(root('./.openai/hosting.json'));
  await mkdir(root('./dist/.openai/'), { recursive: true });
  await writeFile(root('./dist/.openai/hosting.json'), manifest);
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
await writeFile(root('./dist/server/index.js'), `${sources.join('\n')}\n
const assets = ${JSON.stringify(assets)};
const handle = createHandler((path) => {
  if (!Object.hasOwn(assets, path)) return null;
  const { data, type } = assets[path];
  return { type, body: Uint8Array.from(atob(data), (char) => char.charCodeAt(0)) };
}, ${JSON.stringify(browserAssets)});
export default { fetch: handle };
`);
console.log(`Built Worker with ${Object.keys(assets).length} assets.`);
