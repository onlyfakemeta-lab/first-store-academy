// Course price; keep in step with assets/js/common.js.
export const PRICE = 500;
export const cleanCode = v => String(v || '').trim().toUpperCase().slice(0, 24);
export const priceWith = percent => Math.round(PRICE * (100 - percent) / 100);
