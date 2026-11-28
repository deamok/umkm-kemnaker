import Store from '../store.js?v=24';
import { renderProductCard } from '../components/productCard.js?v=24';
import { debounce } from '../utils.js?v=24';

export async function render(params) {
  const urlParams = new URLSearchParams(window.location.hash.split('?')[1] || '');
  const initialQuery = urlParams.get('q') || '';
  const initialCategory = urlParams.get('category') || 'all';

  const categories = [
    { key: 'all', label: 'Semua' },
    { key: 'makanan', label: 'Makanan' },
    { key: 'minuman', label: 'Minuman' },
    { key: 'lainnya', label: 'Lainnya' }
  ];

  return `
    <div class="container catalog-page fade-in">
      <header class="page-header">
        <div class="page-header__main">
          <span class="eyebrow">Etalase kantor</span>
          <h1>Katalog produk</h1>
          <p class="page-header__description">Semua jajanan dan kreasi rekan pegawai Kemnaker, siap diantar ke ruangan Anda.</p>
        </div>
        <div class="page-header__action">
          <a href="#/register" class="btn btn-outline btn-sm">
            <i data-lucide="store" style="width:15px;height:15px;"></i> Buka warung
          </a>
        </div>
      </header>

      <div class="search-bar" style="max-width:540px;margin-bottom:16px;">
        <i data-lucide="search" style="position:absolute;left:15px;top:50%;transform:translateY(-50%);width:17px;height:17px;color:var(--muted);"></i>
        <input type="text" id="product-search" class="search-input" placeholder="Cari produk…" value="${initialQuery.replace(/"/g, '&quot;')}">
      </div>

      <div class="flex-between" style="flex-wrap:wrap;gap:12px;margin-bottom:20px;">
        <div class="filter-bar" id="category-filters">
          ${categories.map((cat) => `
            <button type="button" class="filter-chip ${initialCategory === cat.key ? 'active' : ''}" data-category="${cat.key}">
              ${cat.label}
            </button>
          `).join('')}
        </div>
        <select id="product-sort" class="form-select" style="width:auto;min-height:38px;padding:6px 38px 6px 13px;font-weight:700;">
          <option value="newest">Terbaru</option>
          <option value="price-asc">Harga terendah</option>
          <option value="price-desc">Harga tertinggi</option>
          <option value="name-asc">Nama A–Z</option>
        </select>
      </div>

      <div id="product-grid-container" style="min-height:360px;">
        <div class="skeleton" style="height:280px;border-radius:var(--radius-xl);"></div>
      </div>
    </div>
  `;
}

export async function afterRender() {
  if (window.lucide) window.lucide.createIcons();

  const searchInput = document.getElementById('product-search');
  const filterChips = document.querySelectorAll('.filter-chip');
  const sortSelect = document.getElementById('product-sort');
  const gridContainer = document.getElementById('product-grid-container');

  let currentQuery = searchInput?.value.toLowerCase() || '';
  let currentCategory = document.querySelector('.filter-chip.active')?.dataset.category || 'all';
  let currentSort = sortSelect?.value || 'newest';

  // Ambil data penjual sekali, bukan 2 query per kartu produk (N+1).
  let sellerIndexPromise = null;
  const getSellerIndex = () => {
    if (!sellerIndexPromise) {
      sellerIndexPromise = Promise.all([Store.getAllLapaks(), Store.getUsers()]).then(([lapaks, users]) => ({
        lapakByUser: new Map(lapaks.map((l) => [l.userId, l])),
        userById: new Map(users.map((u) => [u.id, u]))
      }));
    }
    return sellerIndexPromise;
  };

  const updateGrid = async () => {
    let products = [];
    const { lapakByUser, userById } = await getSellerIndex();

    if (currentQuery) {
      products = await Store.searchProducts(currentQuery);
      if (currentCategory !== 'all') products = products.filter((p) => p.category === currentCategory);
    } else if (currentCategory !== 'all') {
      products = await Store.getProductsByCategory(currentCategory);
    } else {
      products = await Store.getProducts();
    }

    products.sort((a, b) => {
      if (currentSort === 'newest') return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      if (currentSort === 'price-asc') return a.price - b.price;
      if (currentSort === 'price-desc') return b.price - a.price;
      if (currentSort === 'name-asc') return String(a.name).localeCompare(String(b.name));
      return 0;
    });

    if (!products.length) {
      gridContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">🔍</div>
          <h3>Produk tidak ditemukan</h3>
          <p>Coba kata kunci lain atau ubah filter kategori.</p>
        </div>
      `;
      return;
    }

    const cardsHtml = products
      .map((p) => renderProductCard(p, lapakByUser.get(p.sellerId) || userById.get(p.sellerId)))
      .join('');

    gridContainer.innerHTML = `
      <div class="product-grid fade-in">${cardsHtml}</div>
      <p style="margin-top:18px;color:var(--muted);font-size:12.5px;">Menampilkan ${products.length} produk</p>
    `;

    if (window.lucide) window.lucide.createIcons();
  };

  searchInput?.addEventListener('input', debounce((e) => {
    currentQuery = e.target.value.toLowerCase();
    updateGrid();
  }, 300));

  filterChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      filterChips.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      currentCategory = chip.dataset.category;
      updateGrid();
    });
  });

  sortSelect?.addEventListener('change', (e) => {
    currentSort = e.target.value;
    updateGrid();
  });

  updateGrid();
}
