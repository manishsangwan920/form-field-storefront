import { products } from './catalog.mjs';

const productPhotos = new Set(products.map(({ image }) => image));
const assetTypes = {
  '/index.html': 'text/html; charset=utf-8',
  '/shop.css': 'text/css; charset=utf-8',
  '/shop.js': 'text/javascript; charset=utf-8',
  '/images/hero.jpg': 'image/jpeg'
};

export function assetType(path) {
  if (productPhotos.has(path)) return 'image/jpeg';
  return Object.hasOwn(assetTypes, path) ? assetTypes[path] : null;
}
