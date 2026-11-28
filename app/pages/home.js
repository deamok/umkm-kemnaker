import Store from '../store.js?v=24';
import Auth from '../auth.js?v=24';
import Router from '../router.js?v=24';
import { renderProductCard } from '../components/productCard.js?v=24';
import { escapeHtml } from '../utils.js?v=24';

export async function render() {
  const [allProducts, lapaks, orderCount, allUsers, visitorCount] = await Promise.all([
    Store.getProducts(),
    Store.getAllLapaks(),
    Store.getOrderCount().catch(() => 0),
    Store.getUsers(),
    Store.getVisitorCount()
  ]);

  // Kelompokkan sekali saja — menghindari puluhan query N+1 seperti versi lama.
  const productsBySeller = new Map();
  for (const p of allProducts) {
    const key = p.sellerId || '';
    if (!productsBySeller.has(key)) productsBySeller.set(key, []);
    productsBySeller.get(key).push(p);
  }
  const usersById = new Map(allUsers.map((u) => [u.id, u]));

  const totalSold = allProducts.reduce((sum, p) => sum + (Number(p.sold) || 0), 0);
  const featured = [...allProducts]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 8);

  const featuredHtml = featured.map((p) => {
    const seller = usersById.get(p.sellerId) || null;
    return renderProductCard(p, seller);
  }).join('');

  const lapakCards = lapaks.slice(0, 12).map((lapak, i) => {
    const seller = usersById.get(lapak.userId) || {};
    const count = (productsBySeller.get(lapak.userId) || []).length;
    const hasBanner = lapak.banner && (lapak.banner.startsWith('data:image') || lapak.banner.startsWith('http'));
    const avatar = seller.avatar?.startsWith('data:image')
      ? `<img src="${seller.avatar}" alt="" loading="lazy" decoding="async">`
      : `<span>${seller.avatar || '🏪'}</span>`;

    return `
      <a class="lapak-card card card-hover slide-up delay-${(i % 4) + 1}" href="#/lapak/${lapak.userId}"
         style="display:flex;flex-direction:column;align-items:center;gap:9px;padding:16px 12px;text-align:center;">
        <span style="display:flex;width:52px;height:52px;align-items:center;justify-content:center;overflow:hidden;border-radius:16px;background:${hasBanner ? `url('${lapak.banner}') center/cover` : 'var(--gold-soft)'};font-size:23px;color:var(--gold-deep);">
          ${avatar}
        </span>
        <span style="min-width:0;width:100%;">
          <strong style="display:block;overflow:hidden;color:var(--ink);font-size:13px;font-weight:800;line-height:1.35;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(lapak.name || 'Warung')}</strong>
          <small style="color:var(--muted);font-size:11px;font-weight:600;">${count} produk</small>
        </span>
      </a>
    `;
  }).join('');

  const stats = [
    { label: 'Produk', value: allProducts.length, icon: 'package' },
    { label: 'Terjual', value: totalSold, icon: 'shopping-bag' },
    { label: 'Transaksi', value: orderCount, icon: 'receipt' },
    { label: 'Warung', value: lapaks.length, icon: 'store' },
    { label: 'Pengguna', value: allUsers.length, icon: 'users' },
    { label: 'Pengunjung', value: visitorCount, icon: 'eye' }
  ];

  const statsHtml = stats.map((s, i) => `
    <div class="stat-card ${i === 1 ? 'stat-card--green' : ''} slide-up delay-${(i % 6) + 1}">
      <span class="stat-card__icon"><i data-lucide="${s.icon}"></i></span>
      <span class="stat-label">${s.label}</span>
      <strong class="stat-value">${Number(s.value).toLocaleString('id-ID')}</strong>
    </div>
  `).join('');

  return `
    <div class="page-home fade-in">
      <!-- Hero -->
      <section class="hero">
        <div class="container hero__inner">
          <div class="hero-content slide-up">
            <span class="eyebrow"><i data-lucide="sparkles" style="width:14px;height:14px;"></i> Marketplace pegawai Kemnaker</span>
            <h1 class="hero-title">Jajan enak,<br><em>diantar ke meja.</em></h1>
            <p class="hero-subtitle">
              Tempatnya mencari produk UMKM hasil kreasi rekan kantor — makanan, minuman, dan jajanan.
              Pesan dari meja, diantar tanpa ongkir.
            </p>
            <div class="hero-cta">
              <a href="#/products" class="btn btn-primary btn-lg">
                Belanja sekarang <i data-lucide="arrow-right" style="width:17px;height:17px;"></i>
              </a>
            </div>
            <div class="hero__proof">
              <span><i data-lucide="truck"></i> Gratis ongkir kantor</span>
              <span><i data-lucide="qr-code"></i> Transfer · QRIS · COD</span>
              <span><i data-lucide="shield-check"></i> Penjual rekan sendiri</span>
            </div>
          </div>

          <div class="hero__visual slide-up delay-2">
            <div class="hero__frame">
              <img src="img/hero-bazar.jpg" alt="Ilustrasi Bazar UMKM Kemnaker di halaman kantor" loading="eager" fetchpriority="high" decoding="async">
            </div>
            <div class="hero__badge hero__badge--a">
              <i><span style="font-size:15px;">🏪</span></i>
              <span>${lapaks.length} warung aktif<small>siap terima pesanan</small></span>
            </div>
            <div class="hero__badge hero__badge--b">
              <i><span style="font-size:15px;">🍱</span></i>
              <span>${allProducts.length} menu pilihan<small>dari dapur rekan kerja</small></span>
            </div>
          </div>
        </div>
      </section>

      <!-- Statistik -->
      <section class="section" style="padding-bottom:0;">
        <div class="container">
          <div class="section-header">
            <div>
              <span class="eyebrow">Sejauh ini</span>
              <h2 class="section-title">Ramai terus, dari kantor sendiri</h2>
            </div>
          </div>
          <div class="stat-grid">${statsHtml}</div>
        </div>
      </section>

      <!-- Kategori -->
      <section class="section" style="padding-bottom:0;">
        <div class="container">
          <div class="category-grid">
            <a class="category-card" href="#/products?category=makanan">
              <span class="category-icon">🍜</span>
              <span><span class="category-name">Makanan</span><small>Nasi, lauk, kudapan berat</small></span>
            </a>
            <a class="category-card" href="#/products?category=minuman">
              <span class="category-icon">🥤</span>
              <span><span class="category-name">Minuman</span><small>Kopi, teh, es segar</small></span>
            </a>
            <a class="category-card" href="#/products?category=kerajinan">
              <span class="category-icon">🎨</span>
              <span><span class="category-name">Kerajinan</span><small>Karya tangan pegawai</small></span>
            </a>
            <a class="category-card" href="#/products?category=lainnya">
              <span class="category-icon">📦</span>
              <span><span class="category-name">Lainnya</span><small>Kejutan lain dari warung</small></span>
            </a>
          </div>
        </div>
      </section>

      <!-- Produk terbaru -->
      <section class="section">
        <div class="container">
          <div class="section-header">
            <div>
              <span class="eyebrow">Baru masuk</span>
              <h2 class="section-title">Produk terbaru</h2>
              <p style="margin-top:4px;color:var(--muted);font-size:14px;">Pilihan segar dari warung-warung rekan kantor.</p>
            </div>
            <a href="#/products" class="btn btn-outline btn-sm">Lihat semua <i data-lucide="arrow-right" style="width:15px;height:15px;"></i></a>
          </div>
          ${featured.length > 0
            ? `<div class="product-grid">${featuredHtml}</div>`
            : `<div class="empty-state"><div class="empty-state-icon">🍽️</div><h3>Belum ada produk</h3><p>Warung pertama bisa jadi milik Anda. Buka warung dan unggah menu andalan.</p><button class="btn btn-primary mt-4" id="btn-open-store">Buka warung</button></div>`}
        </div>
      </section>

      <!-- Warung terdaftar -->
      <section class="section" style="padding-top:0;">
        <div class="container">
          <div class="section-header">
            <div>
              <span class="eyebrow">Kenalan dulu</span>
              <h2 class="section-title">Warung terdaftar</h2>
            </div>
          </div>
          ${lapaks.length > 0
            ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;">${lapakCards}</div>`
            : `<div class="empty-state"><div class="empty-state-icon">🏪</div><h3>Belum ada warung</h3><p>Jadilah yang pertama membuka lapak di kantor.</p></div>`}
        </div>
      </section>

      <!-- Cara pesan -->
      <section class="section" style="padding-top:0;">
        <div class="container">
          <div class="card" style="padding:0;overflow:hidden;border-radius:26px;">
            <div class="home-steps">
              ${[
                { n: '01', t: 'Pilih menu', d: 'Jelajahi katalog atau warung favorit, masukkan ke keranjang.', icon: 'search' },
                { n: '02', t: 'Checkout', d: 'Pilih antar ke ruangan atau ambil sendiri, lalu bayar sesuai metode warung.', icon: 'clipboard-check' },
                { n: '03', t: 'Diantar ke meja', d: 'Penjual memproses dan mengantar. Status pesanan dikabari via WhatsApp.', icon: 'truck' }
              ].map((step) => `
                <div class="home-step">
                  <span class="eyebrow">Langkah ${step.n}</span>
                  <div style="display:flex;align-items:center;gap:9px;margin:8px 0 6px;">
                    <i data-lucide="${step.icon}" style="width:19px;height:19px;color:var(--green);"></i>
                    <h3 style="font-size:16px;font-weight:800;">${step.t}</h3>
                  </div>
                  <p style="color:var(--muted);font-size:13px;line-height:1.6;">${step.d}</p>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </section>

      <!-- CTA penjual -->
      <section class="section" style="padding-top:0;padding-bottom:56px;">
        <div class="container">
          <div style="position:relative;overflow:hidden;padding:40px;border-radius:30px;background:linear-gradient(135deg,#1f5a42,#133b2d);color:#f4ecd9;text-align:center;">
            <span class="eyebrow eyebrow--light" style="justify-content:center;">Untuk pegawai Kemnaker</span>
            <h2 style="margin:10px auto 8px;max-width:620px;color:#fbf2df;font-size:clamp(26px,3vw,38px);">Punya masakan andalan? <em style="color:var(--gold-bright);">Buka warung hari ini.</em></h2>
            <p style="max-width:520px;margin:0 auto 20px;color:rgba(251,242,223,0.72);font-size:14.5px;line-height:1.6;">
              Gratis, tanpa biaya admin. Cukup unggah menu, atur metode bayar, dan terima pesanan dari rekan kantor.
            </p>
            <button type="button" class="btn btn-gold btn-lg" id="btn-cta-sell-2">
              <i data-lucide="rocket" style="width:17px;height:17px;"></i> Mulai jualan
            </button>
          </div>
        </div>
      </section>
    </div>
  `;
}

export function afterRender() {
  const handleOpenStore = () => {
    Router.navigate(Auth.isLoggedIn() ? '/dashboard' : '/register');
  };

  document.getElementById('btn-cta-sell')?.addEventListener('click', handleOpenStore);
  document.getElementById('btn-cta-sell-2')?.addEventListener('click', handleOpenStore);
  document.getElementById('btn-open-store')?.addEventListener('click', handleOpenStore);
  document.getElementById('btn-explore')?.addEventListener('click', () => Router.navigate('/products'));

  document.querySelectorAll('.lapak-card').forEach((card) => {
    card.addEventListener('click', () => {
      const href = card.getAttribute('href');
      if (href) {
        window.location.hash = href.replace(/^#/, '');
      }
    });
  });

  if (window.lucide) window.lucide.createIcons();
}
