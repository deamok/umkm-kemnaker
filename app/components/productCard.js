import { formatRupiah, getCategoryEmoji, escapeHtml } from '../utils.js?v=24';

/**
 * Kartu produk untuk beranda, katalog, dan halaman lapak.
 */
export function renderProductCard(product, seller) {
  const isBase64 = product.image && product.image.startsWith('data:image');
  const emoji = product.image || getCategoryEmoji(product.category);
  const sellerName = seller?.warungName || seller?.name || seller?.lapakName || 'Warung Kemnaker';
  const cat = ['makanan', 'minuman', 'kerajinan', 'lainnya'].includes(product.category) ? product.category : 'lainnya';

  const badge = product.status === 'po'
    ? `<span class="card-badge" style="background:var(--gold);color:#26351f;">Pre-order</span>`
    : '';

  return `
    <a class="product-card" href="#/product/${product.id}">
      <div class="product-image cat-${cat}" style="${isBase64 ? 'background:var(--paper-2);' : ''}">
        ${isBase64
          ? `<img src="${product.image}" alt="${escapeHtml(product.name)}" loading="lazy" decoding="async">`
          : `<span class="product-emoji">${emoji}</span>`}
        ${badge}
      </div>
      <div class="product-info">
        <h3 class="product-name">${escapeHtml(product.name)}</h3>
        <span class="product-seller">
          <i data-lucide="store"></i>
          ${escapeHtml(sellerName)}
        </span>
        <div class="product-price">
          ${formatRupiah(product.price)}
          <small>/ ${escapeHtml(product.unit || 'pcs')}</small>
        </div>
        <span style="color:var(--muted-2);font-size:11px;font-weight:600;">${product.sold || 0} terjual</span>
      </div>
    </a>
  `;
}
