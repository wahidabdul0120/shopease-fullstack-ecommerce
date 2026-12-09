import { useState } from 'react';
import { hueFor, iconFor } from '../utils/format.js';

/**
 * Shows the product's imageUrl when present; otherwise (or if it fails to load) a tinted tile
 * with the category icon, so the catalogue looks complete without any external image hosting.
 */
export default function ProductImage({ name, categoryName, imageUrl, rounded = false }) {
  const [failed, setFailed] = useState(false);
  const hue = hueFor(categoryName || name);
  const cls = `se-tile${rounded ? ' round' : ''}`;

  if (imageUrl && !failed) {
    return (
      <div className={cls} style={{ background: `hsl(${hue} 30% 94%)` }}>
        <img src={imageUrl} alt={name} loading="lazy" onError={() => setFailed(true)} />
      </div>
    );
  }
  return (
    <div className={cls} style={{ background: `hsl(${hue} 38% 88%)`, color: `hsl(${hue} 45% 26%)` }}
      role="img" aria-label={name}>
      <span className="initial" aria-hidden="true">{(name || '?').trim().charAt(0).toUpperCase()}</span>
      <i className={`bi ${iconFor(categoryName)}`} aria-hidden="true" />
    </div>
  );
}
