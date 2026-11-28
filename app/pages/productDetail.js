import Store from '../store.js?v=24';
import Auth from '../auth.js?v=24';
import Router from '../router.js?v=24';
import { formatRupiah, getCategoryLabel, getCategoryEmoji, showToast, escapeHtml } from '../utils.js?v=24';
import { renderProductCard } from '../components/productCard.js?v=24';

// Simpan produk yang sudah diambil di render() agar afterRender tidak query ulang.
let currentProduct = null;

export async function render(params) {
  const productId = params.id;
  const product = await Store.getProduct(productId);
  currentProduct = product;

  if (!product) {
    return `
      <div class="container" style="padding-top:60px;padding-bottom:80px;">
        <div class="empty-state">
          <div class="empty-state-icon">😢</div>
          <h3>Produk tidak ditemukan</h3>
          <p>Produk ini mungkin sudah dihapus penjual.</p>
          <a href="#/products" class="btn btn-primary mt-4">Kembali ke katalog</a>
        </div>
      </div>
    `;
  }

  const [seller, lapak] = await Promise.all([
    Store.getUser(product.sellerId),
    Store.getLapak(product.sellerId)
  ]);
  const sellerName = lapak?.name || seller?.warungName || seller?.name || 'Penjual tidak dikenal';
  const sellerAvatar = seller?.avatar?.startsWith('data:image')
    ? `<img src="${seller.avatar}" alt="">`
    : (seller?.avatar || '🏪');
  const location = [lapak?.eselon1 || seller?.eselon1, lapak?.bagian || seller?.bagian, lapak?.gedung, lapak?.lantai]
    .filter(Boolean).join(' · ');
  const isPreOrder = product.status === 'po';

  const qtyNote = isPreOrder
    ? 'Pre-order — stok tidak dibatasi, pesanan dibuat setelah konfirmasi.'
    : `Stok tersisa ${product.stock ?? 0} ${escapeHtml(product.unit || 'pcs')}.`;

  return `
    <div class="product-detail-page">
      <div class="product-detail-wrapper">
        <div class="product-detail-image-box">
          <div class="product-detail-image-container">
            <button class="product-detail-back-btn" onclick="window.history.back()" aria-label="Kembali">
              <i data-lucide="arrow-left"></i>
            </button>
            <span class="product-detail-ribbon-wrapper">
              <span class="ribbon-badge ${isPreOrder ? 'ribbon-po' : ''}">${isPreOrder ? 'PRE-ORDER' : 'READY'}</span>
            </span>
            ${product.image && product.image.startsWith('data:image')
              ? `<img src="${product.image}" alt="${escapeHtml(product.name)}" class="product-detail-img" decoding="async">`
              : `<span class="product-emoji" style="width:150px;height:150px;font-size:76px;">${product.image || getCategoryEmoji(product.category)}</span>`}
          </div>
        </div>

        <div class="product-detail-info-box">
          <div class="product-detail-info">
            <span class="eyebrow">${getCategoryLabel(product.category)}</span>
            <h1 class="product-detail-name">${escapeHtml(product.name)}</h1>

            <div class="product-detail-meta">
              <span>${product.sold || 0} terjual</span>
              <span class="dot"></span>
              <span>${isPreOrder ? 'Pre-order' : 'Ready stock'}</span>
              <span class="dot"></span>
              <span>${escapeHtml(product.unit || 'pcs')}</span>
            </div>

            <p class="product-detail-desc">${escapeHtml(product.description || 'Belum ada deskripsi produk.')}</p>

            <div class="product-detail-price">
              ${formatRupiah(product.price)}
              <span>/ ${escapeHtml(product.unit || 'pcs')}</span>
              <small style="display:block;margin-top:4px;font-family:var(--font-body);font-size:11.5px;font-weight:600;color:var(--muted);">Minimal ${product.minOrder || 1} ${escapeHtml(product.unit || 'pcs')}</small>
            </div>

            <div class="panel product-detail-buy">
              <div class="flex-between" style="gap:14px;flex-wrap:wrap;">
                <div>
                  <span class="form-label" style="display:block;margin-bottom:6px;">Jumlah</span>
                  <div id="qty-scroll-area" class="qty-stepper" title="Gulir untuk mengubah jumlah">
                    <button type="button" id="btn-qty-minus" aria-label="Kurangi"><i data-lucide="minus"></i></button>
                    <input type="number" id="input-qty" value="${product.minOrder || 1}" min="${product.minOrder || 1}" ${isPreOrder ? '' : `max="${product.stock}"`} readonly>
                    <button type="button" id="btn-qty-plus" aria-label="Tambah"><i data-lucide="plus"></i></button>
                  </div>
                </div>
                <div style="text-align:right;">
                  <span class="form-label" style="display:block;margin-bottom:4px;">Subtotal</span>
                  <strong id="qty-subtotal" style="font-family:var(--font-heading);font-size:21px;font-weight:600;color:var(--green);">${formatRupiah(product.price * (product.minOrder || 1))}</strong>
                </div>
              </div>

              <div class="product-detail-actions">
                <button type="button" id="btn-add-cart" class="btn btn-primary btn-lg" style="flex:1;">
                  <i data-lucide="shopping-bag" style="width:17px;height:17px;"></i> Tambah ke keranjang
                </button>
                <button type="button" id="btn-buy-now" class="btn btn-gold btn-lg">Beli sekarang</button>
                <button type="button" id="btn-chat-seller" class="btn btn-outline btn-lg" data-sellerid="${product.sellerId}" data-sellername="${escapeHtml(sellerName)}" aria-label="Tanya penjual" style="padding:0 14px;">
                  <i data-lucide="message-square" style="width:18px;height:18px;"></i>
                </button>
              </div>

              <p class="form-hint" style="text-align:center;">${qtyNote}</p>
            </div>

            <div class="product-detail-seller seller-link" data-sellerid="${product.sellerId}">
              <span class="chat-avatar" style="width:42px;height:42px;font-size:18px;">${sellerAvatar}</span>
              <div style="flex:1;min-width:0;">
                <span class="form-label" style="display:block;color:var(--muted);font-size: 11.5px;letter-spacing:.08em;">PENJUAL UMKM</span>
                <strong style="display:block;color:var(--ink);font-size:14.5px;font-weight:800;">${escapeHtml(sellerName)}</strong>
                ${location ? `<span style="display:block;color:var(--muted);font-size:11.5px;">${escapeHtml(location)}</span>` : ''}
              </div>
              <i data-lucide="chevron-right" style="width:18px;height:18px;color:var(--muted);"></i>
            </div>

            <div class="product-detail-perks">
              <span><i data-lucide="truck"></i> Gratis ongkir kantor</span>
              <span><i data-lucide="shield-check"></i> Penjual rekan sendiri</span>
              <span><i data-lucide="wallet"></i> Transfer · QRIS · COD</span>
            </div>
          </div>
        </div>
      </div>

      <div id="other-products-container" class="container" style="display:none;margin-top:34px;">
        <div class="section-header">
          <div>
            <span class="eyebrow">Warung ${escapeHtml(sellerName)}</span>
            <h2 class="section-title">Produk lain dari warung ini</h2>
          </div>
        </div>
        <div id="other-products-scroll" class="scroll-row"></div>
      </div>
    </div>
  `;
}

export async function afterRender(params) {
  if (window.lucide) window.lucide.createIcons();

  const productId = params.id;
  const product = currentProduct && currentProduct.id === productId
    ? currentProduct
    : await Store.getProduct(productId);
  if (!product) return;

  const inputQty = document.getElementById('input-qty');
  const btnMinus = document.getElementById('btn-qty-minus');
  const btnPlus = document.getElementById('btn-qty-plus');
  const btnAddCart = document.getElementById('btn-add-cart');
  const btnBuyNow = document.getElementById('btn-buy-now');
  const scrollArea = document.getElementById('qty-scroll-area');
  const subtotalEl = document.getElementById('qty-subtotal');

  const isPreOrder = product.status === 'po';
  const minQty = product.minOrder || 1;
  let qty = minQty;

  const updateQtyDisplay = () => {
    if (inputQty) inputQty.value = qty;
    if (subtotalEl) subtotalEl.textContent = formatRupiah(product.price * qty);
  };

  updateQtyDisplay();

  if (scrollArea) {
    scrollArea.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (e.deltaY < 0) {
        if (isPreOrder || qty < product.stock) { qty++; updateQtyDisplay(); }
      } else if (e.deltaY > 0 && qty > minQty) {
        qty--;
        updateQtyDisplay();
      }
    }, { passive: false });

    let touchStartY = 0;
    scrollArea.addEventListener('touchstart', (e) => {
      touchStartY = e.touches[0].clientY;
      if (e.cancelable) e.preventDefault();
    }, { passive: false });

    scrollArea.addEventListener('touchmove', (e) => {
      if (e.cancelable) e.preventDefault();
      const diff = touchStartY - e.touches[0].clientY;
      if (diff > 12) {
        if (isPreOrder || qty < product.stock) { qty++; updateQtyDisplay(); }
        touchStartY = e.touches[0].clientY;
      } else if (diff < -12 && qty > minQty) {
        qty--;
        updateQtyDisplay();
        touchStartY = e.touches[0].clientY;
      }
    }, { passive: false });
  }

  btnMinus?.addEventListener('click', () => {
    if (qty > minQty) { qty--; updateQtyDisplay(); }
  });

  btnPlus?.addEventListener('click', () => {
    if (isPreOrder || qty < product.stock) { qty++; updateQtyDisplay(); }
  });

  const handleAddToCart = (redirect = false) => {
    if (!Auth.isLoggedIn()) {
      showToast('Silakan login terlebih dahulu.', 'error');
      Router.navigate('/login');
      return;
    }

    if (!isPreOrder && product.stock < qty) {
      showToast('Stok tidak mencukupi!', 'error');
      return;
    }

    Store.addToCart(productId, qty);
    showToast('Produk ditambahkan ke keranjang!', 'success');

    const cartBadge = document.querySelector('.header-icon__badge');
    if (cartBadge) {
      const count = Store.getCartCount();
      cartBadge.textContent = count;
      cartBadge.style.display = count > 0 ? 'flex' : 'none';
    }

    if (redirect) Router.navigate('/cart');
  };

  btnAddCart?.addEventListener('click', () => handleAddToCart(false));
  btnBuyNow?.addEventListener('click', () => handleAddToCart(true));

  const btnChatSeller = document.getElementById('btn-chat-seller');
  btnChatSeller?.addEventListener('click', async () => {
    if (!Auth.isLoggedIn()) {
      showToast('Silakan login terlebih dahulu.', 'error');
      Router.navigate('/login');
      return;
    }

    const currentUser = await Auth.getCurrentUser();
    if (currentUser.id === product.sellerId) {
      showToast('Anda tidak bisa chat dengan diri sendiri.', 'info');
      return;
    }

    const seller = await Store.getUser(product.sellerId);
    const sellerLapak = await Store.getLapak(product.sellerId);
    const sellerDisplayName = sellerLapak?.name || seller?.name || 'Penjual';

    btnChatSeller.disabled = true;

    try {
      const chatId = await Store.getOrCreateChatRoom(
        currentUser.id,
        currentUser.name,
        product.sellerId,
        sellerDisplayName
      );
      await Store.sendMessage(chatId, currentUser.id, `Halo, saya ingin bertanya tentang produk: ${product.name}`, productId);
      Router.navigate('/chat/' + chatId);
    } catch (err) {
      console.error(err);
      showToast('Gagal membuka chat, coba lagi.', 'error');
      btnChatSeller.disabled = false;
    }
  });

  document.querySelectorAll('.seller-link').forEach((el) => {
    el.addEventListener('click', () => Router.navigate('/lapak/' + el.dataset.sellerid));
  });

  // Produk lain dari warung yang sama
  const otherProductsContainer = document.getElementById('other-products-container');
  const otherProductsScroll = document.getElementById('other-products-scroll');

  if (otherProductsContainer && otherProductsScroll) {
    const [sellerProducts, seller] = await Promise.all([
      Store.getProductsBySeller(product.sellerId),
      Store.getUser(product.sellerId)
    ]);
    const otherProducts = sellerProducts.filter((p) => p.id !== productId);

    if (otherProducts.length > 0) {
      otherProductsContainer.style.display = 'block';
      const sellerForCard = seller ? { name: seller.warungName || seller.name } : null;
      otherProductsScroll.innerHTML = otherProducts.map((p) => renderProductCard(p, sellerForCard)).join('');
      if (window.lucide) window.lucide.createIcons();
    }
  }
}
