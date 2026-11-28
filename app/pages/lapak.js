import Store from '../store.js?v=24';
import { timeAgo, escapeHtml } from '../utils.js?v=24';
import { renderProductCard } from '../components/productCard.js?v=24';

export async function render(params) {
  const userId = params.id;
  const [lapak, seller, products] = await Promise.all([
    Store.getLapak(userId),
    Store.getUser(userId),
    Store.getProductsBySeller(userId)
  ]);

  if (!lapak || !seller) {
    return `
      <div class="container" style="padding-top:64px;padding-bottom:80px;">
        <div class="empty-state">
          <div class="empty-state-icon">🏪</div>
          <h3>Lapak tidak ditemukan</h3>
          <p>Lapak yang Anda cari tidak ada atau sudah dihapus.</p>
          <a href="#/" class="btn btn-primary mt-4">Kembali ke beranda</a>
        </div>
      </div>
    `;
  }

  const hasBanner = lapak.banner && (lapak.banner.startsWith('data:image') || lapak.banner.startsWith('http'));
  const bannerStyle = hasBanner
    ? `background-image:url('${lapak.banner}');background-size:cover;background-position:center;`
    : '';

  const avatar = seller.avatar?.startsWith('data:image')
    ? `<img src="${seller.avatar}" alt="${escapeHtml(seller.name || '')}">`
    : `<span style="font-size:44px;">${seller.avatar || '🏪'}</span>`;

  const locationItems = [
    lapak.eselon1 || seller.eselon1,
    lapak.eselon2 || seller.eselon2,
    lapak.bagian || seller.bagian,
    lapak.gedung,
    lapak.lantai
  ].filter(Boolean);

  return `
    <div class="lapak-page fade-in">
      <div class="lapak-banner ${hasBanner ? 'has-image' : ''}" style="${bannerStyle}">
        <span class="lapak-banner__pattern"></span>
      </div>

      <div class="container">
        <div class="lapak-info">
          <div class="lapak-avatar">${avatar}</div>
          <span class="badge badge-green">Warung Kemnaker</span>
          <h1 class="lapak-name">${escapeHtml(lapak.name)}</h1>
          <p class="lapak-desc">${escapeHtml(lapak.description || 'Belum ada deskripsi warung.')}</p>

          ${locationItems.length ? `
            <div class="lapak-location">
              <i data-lucide="map-pin"></i>
              <span>${locationItems.map((v) => escapeHtml(v)).join(' · ')}</span>
            </div>
          ` : ''}

          <div class="lapak-stats">
            <span><i data-lucide="box"></i> ${products.length} produk</span>
            <span><i data-lucide="clock"></i> Bergabung ${timeAgo(lapak.createdAt)}</span>
          </div>
        </div>

        <div class="section-header" style="margin-top:30px;">
          <div>
            <span class="eyebrow">Etalase warung</span>
            <h2 class="section-title">Produk dari ${escapeHtml(lapak.name)}</h2>
          </div>
          ${products.length ? `<span class="badge badge-outline">${products.length} produk</span>` : ''}
        </div>

        ${products.length > 0
          ? `<div class="product-grid">${products.map((p) => renderProductCard(p, seller)).join('')}</div>`
          : `<div class="empty-state"><div class="empty-state-icon">🍽️</div><h3>Belum ada produk</h3><p>Lapak ini belum menambahkan produk apa pun.</p></div>`}
      </div>
    </div>
  `;
}

export function afterRender() {
  if (window.lucide) window.lucide.createIcons();
}
