import Store from '../store.js?v=24';
import Auth from '../auth.js?v=24';
import Router from '../router.js?v=24';
import { formatRupiah, escapeHtml } from '../utils.js?v=24';

export async function render() {
    const pageStyle = `
        <style>
            .cart-page .cart-item { transition: border-color 0.18s ease, box-shadow 0.18s ease; }
            .cart-page .cart-item:hover { border-color: var(--line-strong); box-shadow: var(--shadow-md); }
            .cart-page .ci-name { color: var(--ink); font-size: 14.5px; font-weight: 800; line-height: 1.35; }
            .cart-page .ci-name:hover { color: var(--green); }
            .cart-page .ci-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin-top: 4px; color: var(--muted); font-size: 12px; font-weight: 600; }
            .cart-page .ci-meta .badge { font-size: 11.5px; }
            .cart-page .ci-warning { margin-top: 6px; color: var(--red); font-size: 11.5px; font-weight: 800; }
            .cart-page .cart-qty button { transition: background 0.15s ease, color 0.15s ease; }
            .cart-page .cart-qty button:hover:not(:disabled) { background: var(--green-soft); color: var(--green); }
            .cart-page .cart-qty button:disabled { opacity: 0.35; cursor: not-allowed; }
            .cart-page .ci-subtotal { min-width: 96px; text-align: right; }
            .cart-page .ci-subtotal small { display: block; color: var(--muted-2); font-size: 11px; font-weight: 800; letter-spacing: 0.09em; text-transform: uppercase; }
            .cart-page .ci-subtotal strong { display: block; margin-top: 1px; font-family: var(--font-heading); font-size: 17px; font-weight: 600; letter-spacing: -0.01em; color: var(--green); }
            .cart-page .btn-remove { color: var(--muted); }
            .cart-page .btn-remove:hover { color: var(--red); background: var(--red-soft); }
            .cart-page .cart-summary h2 { font-size: 22px; }
            @media (max-width: 640px) {
                .cart-page .page-header { align-items: flex-start; }
                .cart-page .page-header__action { flex-basis: 100%; }
                .cart-page .cart-item-image { width: 58px; height: 58px; font-size: 24px; }
                .cart-page .cart-item-actions { width: 100%; justify-content: space-between; }
                .cart-page .ci-subtotal { min-width: 0; }
            }
            @media (max-width: 400px) {
                .cart-page .cart-item-actions { flex-wrap: wrap; }
            }
        </style>
    `;

    const pageHeader = `
        <header class="page-header">
            <div class="page-header__main">
                <span class="eyebrow">Keranjang</span>
                <h1>Keranjang belanja</h1>
                <p class="page-header__description">Periksa kembali jajanan pilihan Anda, atur jumlahnya, lalu lanjutkan ke pembayaran saat semuanya sudah pas.</p>
            </div>
            <div class="page-header__action">
                <a href="#/products" class="btn btn-secondary btn-sm">
                    <i data-lucide="arrow-left" style="width:15px;height:15px;"></i> Lanjut belanja
                </a>
            </div>
        </header>
    `;

    if (!Auth.isLoggedIn()) {
        return `
            ${pageStyle}
            <div class="cart-page container fade-in">
                ${pageHeader}
                <div class="empty-state">
                    <div class="empty-state-icon"><i data-lucide="lock" style="width:26px;height:26px;"></i></div>
                    <h3>Anda belum login</h3>
                    <p>Silakan login untuk melihat keranjang belanja Anda.</p>
                    <a href="#/login" class="btn btn-primary mt-4">Login sekarang</a>
                </div>
            </div>
        `;
    }

    const cartItems = Store.getCart();

    if (cartItems.length === 0) {
        return `
            ${pageStyle}
            <div class="cart-page container fade-in">
                ${pageHeader}
                <div class="empty-state">
                    <div class="empty-state-icon">🛒</div>
                    <h3>Keranjang masih kosong</h3>
                    <p>Anda belum menambahkan produk apapun ke keranjang. Yuk mulai jelajahi jajanan rekan pegawai Kemnaker.</p>
                    <a href="#/products" class="btn btn-primary mt-4">Mulai belanja</a>
                </div>
            </div>
        `;
    }

    let subtotal = 0;
    let cartRowsHtml = '';
    let totalQty = 0;

    // Ambil semua produk sekaligus (paralel), bukan satu per satu berurutan.
    const resolvedItems = await Promise.all(
        cartItems.map(async (item) => ({ item, product: await Store.getProduct(item.productId) }))
    );

    for (const { item, product } of resolvedItems) {
        if (!product) {
            cartRowsHtml += `
                <article class="cart-item" style="border-style:dashed;background:var(--paper-2);">
                    <div class="cart-item-image" style="background:var(--red-soft);">🚫</div>
                    <div class="cart-item-info">
                        <h3 style="color:var(--muted);">Produk tidak tersedia</h3>
                        <p>Produk ini sudah tidak dijual lagi. Hapus dari keranjang untuk melanjutkan.</p>
                    </div>
                    <div class="cart-item-actions" style="justify-content:flex-end;">
                        <button type="button" class="btn btn-sm btn-danger btn-remove" data-id="${item.productId}">Hapus</button>
                    </div>
                </article>
            `;
            continue;
        }

        const isPreOrder = product.status === 'po';
        const itemTotal = product.price * item.qty;
        subtotal += itemTotal;
        totalQty += item.qty;
        const isStockInsufficient = !isPreOrder && item.qty > product.stock;
        const rawImage = typeof product.image === 'string' ? product.image : '';
        const isImageFile = /^data:image\//i.test(rawImage) || /^https?:\/\//i.test(rawImage);
        const imageHtml = isImageFile
            ? `<img src="${rawImage}" alt="${escapeHtml(product.name)}">`
            : `<span aria-hidden="true">${rawImage && rawImage.length <= 4 ? escapeHtml(rawImage) : '📦'}</span>`;

        cartRowsHtml += `
            <article class="cart-item">
                <div class="cart-item-image">${imageHtml}</div>

                <div class="cart-item-info">
                    <h3>
                        <a href="#/product/${product.id}" class="ci-name">${escapeHtml(product.name)}</a>
                    </h3>
                    <p class="ci-meta">
                        ${formatRupiah(product.price)} / ${escapeHtml(product.unit || 'pcs')}
                        ${isPreOrder ? '<span class="badge badge-gold" style="margin-left:6px;">Pre-order</span>' : ''}
                        ${(!isPreOrder && product.minOrder > 1) ? `<span class="badge badge-outline" style="margin-left:6px;">Min. ${product.minOrder}</span>` : ''}
                    </p>
                    ${isStockInsufficient ? `<p class="ci-warning">Stok tersisa ${product.stock} — kurangi jumlah sebelum checkout.</p>` : ''}
                </div>

                <div class="cart-item-actions">
                    <div class="cart-qty">
                        <button type="button" class="btn-qty-change" data-id="${product.id}" data-change="-1" aria-label="Kurangi jumlah">−</button>
                        <span>${item.qty}</span>
                        <button type="button" class="btn-qty-change" data-id="${product.id}" data-change="1" aria-label="Tambah jumlah" ${(!isPreOrder && item.qty >= product.stock) ? 'disabled' : ''}>+</button>
                    </div>

                    <div class="ci-subtotal">
                        <small>Subtotal</small>
                        <strong>${formatRupiah(itemTotal)}</strong>
                    </div>

                    <button type="button" class="btn btn-icon btn-remove" data-id="${product.id}" title="Hapus produk" aria-label="Hapus ${escapeHtml(product.name)} dari keranjang">
                        <i data-lucide="trash-2" style="width:16px;height:16px;"></i>
                    </button>
                </div>
            </article>
        `;
    }

    const total = subtotal;

    return `
        ${pageStyle}
        <div class="cart-page container fade-in">
            ${pageHeader}

            <div class="cart-layout">
                <section class="cart-items" aria-label="Daftar produk di keranjang">
                    ${cartRowsHtml}
                </section>

                <aside class="cart-summary" aria-label="Ringkasan belanja">
                    <span class="eyebrow">Ringkasan</span>
                    <h2 style="margin-top:6px;">Ringkasan belanja</h2>
                    <p class="text-sm text-muted" style="margin-top:5px;">${cartItems.length} jenis produk · ${totalQty} item</p>

                    <div class="divider" style="margin:14px 0 6px;"></div>

                    <div class="cart-summary-row">
                        <span class="text-muted">Total harga</span>
                        <span class="font-bold" style="color:var(--ink);">${formatRupiah(subtotal)}</span>
                    </div>
                    <div class="cart-summary-row">
                        <span class="text-muted">Ongkos kirim</span>
                        <span class="font-bold text-success">Gratis</span>
                    </div>

                    <div class="cart-summary-total" style="margin-top:10px;">
                        <span>Total belanja</span>
                        <span>${formatRupiah(total)}</span>
                    </div>

                    <button type="button" class="btn btn-primary btn-block btn-lg" id="btn-checkout" style="margin-top:16px;">
                        Beli sekarang
                        <i data-lucide="arrow-right" style="width:17px;height:17px;"></i>
                    </button>

                    <p class="text-xs text-muted" style="margin-top:11px;text-align:center;line-height:1.65;">
                        Pesanan diproses penjual setelah pembayaran dikonfirmasi.
                    </p>
                </aside>
            </div>
        </div>
    `;
}

export function afterRender() {
    if (window.lucide) {
        window.lucide.createIcons();
    }

    if (!Auth.isLoggedIn() || Store.getCart().length === 0) return;

    // Handle quantity changes
    document.querySelectorAll('.btn-qty-change').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const productId = e.currentTarget.dataset.id;
            const change = parseInt(e.currentTarget.dataset.change);
            
            const cartItem = Store.getCart().find(item => item.productId === productId);
            if (cartItem) {
                const product = await Store.getProduct(productId);
                const isPreOrder = product.status === 'po';
                let newQty = cartItem.qty + change;
                const minQty = product.minOrder || 1;
                
                if (newQty < minQty) newQty = minQty;
                if (!isPreOrder && newQty > product.stock) newQty = product.stock;
                
                if (newQty !== cartItem.qty) {
                    Store.updateCartQty(productId, newQty);
                    Router.handleRoute();
                }
            }
        });
    });

    // Handle remove
    document.querySelectorAll('.btn-remove').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const productId = e.currentTarget.dataset.id;
            if (confirm('Hapus produk ini dari keranjang?')) {
                Store.removeFromCart(productId);
                Router.handleRoute();
            }
        });
    });

    // Handle checkout
    document.getElementById('btn-checkout')?.addEventListener('click', async () => {
        const cartItems = Store.getCart();
        let hasError = false;
        
        for (const item of cartItems) {
            const product = await Store.getProduct(item.productId);
            if (!product) { hasError = true; break; }
            // Pre-order: skip stock check
            if (product.status !== 'po' && item.qty > product.stock) {
                hasError = true;
                break;
            }
        }
        
        if (hasError) {
            alert('Beberapa produk tidak tersedia atau stok tidak mencukupi. Silakan periksa keranjang Anda.');
            return;
        }
        
        Router.navigate('/checkout');
    });
}
