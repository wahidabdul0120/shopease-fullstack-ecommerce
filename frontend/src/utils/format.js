const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export const formatMoney = (value) => money.format(Number(value ?? 0));

export const formatDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
    : '';

export const formatDateTime = (iso) =>
  iso
    ? new Date(iso).toLocaleString('en-US', {
        year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
      })
    : '';

export const titleCase = (value = '') =>
  value.toLowerCase().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

/** Stable hue (0-359) derived from a string, used to tint product tiles per category. */
export function hueFor(text = '') {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) % 360;
  return hash;
}

const ICONS = {
  electronics: 'bi-headphones',
  'home & kitchen': 'bi-cup-hot',
  fashion: 'bi-handbag',
  books: 'bi-book',
  'sports & outdoors': 'bi-bicycle',
  'beauty & care': 'bi-droplet-half',
};

export const iconFor = (categoryName = '') => ICONS[categoryName.toLowerCase()] || 'bi-box-seam';
