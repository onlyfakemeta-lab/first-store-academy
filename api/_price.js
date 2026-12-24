// Course price; keep in step with assets/js/common.js.
export const PRICE = 1200;
export const cleanCode = v => String(v || '').trim().toUpperCase().slice(0, 24);
// A code either sets the price itself or takes a percentage off.
export const priceWith = promo => Math.min(PRICE, promo.price ?? Math.round(PRICE * (100 - promo.percent) / 100));
