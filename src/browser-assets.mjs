import { readFile } from 'node:fs/promises';
import { minify } from 'terser';
import { assetType } from './assets.mjs';

export async function compileBrowserAssets() {
  const [script, commonStyles, shopStyles] = await Promise.all([
    readFile(new URL('../public/shop.js', import.meta.url), 'utf8'),
    readFile(new URL('../public/shop.css', import.meta.url), 'utf8'),
    readFile(new URL('./shop-layout.css', import.meta.url), 'utf8')
  ]);

  async function storefront(alternateLayout) {
    const { code } = await minify(script, {
      module: true,
      compress: { global_defs: { alternateLayout }, passes: 2 }
    });
    return {
      '/shop.js': { body: code, type: assetType('/shop.js') },
      '/shop.css': { body: alternateLayout ? `${commonStyles}\n${shopStyles}` : commonStyles, type: assetType('/shop.css') }
    };
  }

  const [shop, store] = await Promise.all([storefront(true), storefront(false)]);
  return { shop, store };
}
