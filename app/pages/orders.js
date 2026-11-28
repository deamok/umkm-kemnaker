import Store from '../store.js?v=24';
import Auth from '../auth.js?v=24';
import Router from '../router.js?v=24';
import { showToast, timeAgo, formatIndonesianDate, formatRupiah, escapeHtml } from '../utils.js?v=24';
import { showReceiptModal } from '../components/receiptModal.js?v=24';

export async function render(params) {
    if (!Auth.isLoggedIn()) {
        setTimeout(() => Router.navigate('/login'), 0);
        return `<div class="container text-center mt-5"><p>Mengarahkan ke halaman login...</p></div>`;
    }

    const user = await Auth.getCurrentUser();
    const orders = await Store.getOrders(user.id);

    // Prefetch semua penjual sekali (menghindari 2 query per pesanan).
    const [allLapaks, allUsers] = await Promise.all([Store.getAllLapaks(), Store.getUsers()]);
    const lapakByUser = new Map(allLapaks.map((l) => [l.userId, l]));
    const userById = new Map(allUsers.map((u) => [u.id, u]));

    const toggleDetail = `onclick="const c=this.closest('.order-card');c.classList.toggle('open');c.querySelector('.order-detail').classList.toggle('hidden');"`;

    const renderBuyerOrderRow = (order, index) => {
        const sellerLapak = lapakByUser.get(order.sellerId);
        const seller = userById.get(order.sellerId);
        const sellerName = sellerLapak?.name || seller?.warungName || seller?.name || 'Lapak tidak diketahui';

        const statusMap = {
            'pending': 'menunggu',
            'processing': 'proses',
            'shipped': 'kirim',
            'completed': 'selesai',
            'cancelled': 'dibatalkan'
        };
        const displayStatus = statusMap[order.status] || order.status;

        const savedDate = order.estimatedDelivery || '';
        const formattedSavedDate = savedDate ? formatIndonesianDate(savedDate, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : '';
        const etaFallback = order.status === 'completed'
            ? 'Pesanan sudah diterima'
            : order.status === 'cancelled'
                ? 'Pesanan dibatalkan'
                : 'Belum diatur penjual';
        const etaText = savedDate
            ? `${formattedSavedDate}${order.deliveryTime ? ` · ${escapeHtml(order.deliveryTime)}` : ''}`
            : etaFallback;
        const etaIsMuted = !savedDate;

        const paymentMethodLabel = {
            'transfer': 'Transfer Bank',
            'qris': 'QRIS',
            'cod': 'COD'
        }[order.paymentMethod] || order.paymentMethod || '-';

        const itemCount = (order.items || []).reduce((n, i) => n + (Number(i.qty) || 0), 0);

        const itemsHtml = (order.items || []).map((i, iIndex) => `
            <div class="order-line">
                <span class="order-line__no">${iIndex + 1}</span>
                <div class="order-line__info">
                    <div class="order-line__name">${escapeHtml(i.name)}</div>
                    <div class="order-line__meta">${i.qty} × ${formatRupiah(i.price)}</div>
                </div>
                <div class="order-line__price">${formatRupiah(i.price * i.qty)}</div>
            </div>
        `).join('');

        return `
            <article class="order-card">
                <header class="order-header" ${toggleDetail} role="button" tabindex="0"
                        onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();this.click();}"
                        aria-label="Buka detail pesanan ${escapeHtml(order.id)}">
                    <div class="order-header__main">
                        <span class="order-id">#${order.id}</span>
                        <p class="order-sub">
                            <span class="badge badge-outline order-pay">${escapeHtml(paymentMethodLabel)}</span>
                            <i data-lucide="store" style="width:13px;height:13px;"></i>
                            <span class="truncate">${escapeHtml(sellerName)}</span>
                            <span class="order-dot"></span>
                            <span>${escapeHtml(timeAgo(order.createdAt))}</span>
                        </p>
                    </div>
                    <div class="order-header__aside">
                        <span class="order-status ${order.status} capitalize">${displayStatus}</span>
                        <span class="order-chevron" aria-hidden="true">
                            <i data-lucide="chevron-down" style="width:15px;height:15px;"></i>
                        </span>
                    </div>
                </header>

                <div class="order-items">
                    ${itemsHtml}
                </div>

                <div class="order-detail hidden">
                    <div class="panel order-detail-panel">
                        <div class="order-detail-grid">
                            <div>
                                <span class="order-detail-title">Pembayaran</span>
                                <div class="order-kv">
                                    <span>Metode</span>
                                    <strong>${escapeHtml(paymentMethodLabel)}</strong>
                                </div>
                                <div class="order-kv">
                                    <span>Jumlah item</span>
                                    <strong>${itemCount} item</strong>
                                </div>
                                ${order.qrisNominalImage ? `
                                    <div class="order-qris">
                                        <span class="order-detail-title" style="border:0;margin-bottom:0;padding-bottom:0;">QRIS tagihan pas</span>
                                        <div class="text-xs text-muted" style="margin-top:3px;">Total: <strong style="color:var(--ink);">${formatRupiah(order.totalPrice)}</strong></div>
                                        <a href="#/bayar-qris?orderId=${order.id}" title="Buka QRIS pembayaran">
                                            <img src="${order.qrisNominalImage}" alt="QRIS tagihan ${escapeHtml(order.id)}">
                                        </a>
                                        <a href="#/bayar-qris?orderId=${order.id}" class="btn btn-sm btn-soft">
                                            Buka halaman QRIS
                                        </a>
                                    </div>
                                ` : ''}
                                ${((order.paymentMethod === 'transfer' || order.paymentMethod === 'qris') && order.paymentProof) ? `
                                    <div style="margin-top:12px;">
                                        <span class="order-detail-title">Bukti bayar</span>
                                        <a href="${order.paymentProof}" target="_blank" title="Klik untuk memperbesar">
                                            <img src="${order.paymentProof}" class="order-proof" alt="Bukti pembayaran ${escapeHtml(order.id)}">
                                        </a>
                                    </div>
                                ` : ''}
                            </div>
                            <div>
                                <span class="order-detail-title">Pengiriman</span>
                                <div class="order-kv">
                                    <span>Estimasi tiba</span>
                                    <strong>${etaText}</strong>
                                </div>
                                <div class="order-kv">
                                    <span>Alamat</span>
                                    <strong>${escapeHtml(order.address || 'Belum diisi')}</strong>
                                </div>
                                <div class="order-kv">
                                    <span>Penjual</span>
                                    <strong>${escapeHtml(sellerName)}</strong>
                                </div>
                                <div class="order-kv">
                                    <span>Dibuat</span>
                                    <strong>${escapeHtml(timeAgo(order.createdAt))}</strong>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <footer class="order-footer">
                    <div class="order-stat">
                        <span class="order-label">Total pesanan</span>
                        <strong class="order-total">${formatRupiah(order.totalPrice)}</strong>
                    </div>
                    <span class="order-vr" aria-hidden="true"></span>
                    <div class="order-stat">
                        <span class="order-label">Estimasi tiba</span>
                        <span class="order-eta ${etaIsMuted ? 'order-eta--muted' : ''}">${etaText}</span>
                    </div>
                    <div class="order-actions">
                        ${order.status === 'shipped' ? `
                            <button type="button" class="btn btn-sm btn-primary btn-confirm-order" data-id="${order.id}">
                                <i data-lucide="check" style="width:15px;height:15px;"></i> Konfirmasi diterima
                            </button>
                        ` : ''}
                        ${order.status === 'pending' ? `
                            <button type="button" class="btn btn-sm btn-danger btn-cancel-order" data-id="${order.id}">
                                <i data-lucide="x" style="width:15px;height:15px;"></i> Batalkan
                            </button>
                        ` : ''}
                        <button type="button" class="btn btn-sm btn-secondary btn-receipt-order" data-id="${order.id}">
                            <i data-lucide="receipt" style="width:15px;height:15px;"></i> Cetak nota
                        </button>
                        <button type="button" class="btn btn-sm btn-ghost btn-toggle-detail" ${toggleDetail}>
                            <i data-lucide="list" style="width:15px;height:15px;"></i> Detail
                        </button>
                        <button type="button" class="btn btn-sm btn-outline btn-chat-seller-order"
                                data-sellerid="${order.sellerId}" data-sellername="${escapeHtml(sellerName)}" data-buyerid="${order.buyerId}">
                            <i data-lucide="message-square" style="width:15px;height:15px;"></i> Chat penjual
                        </button>
                        ${(() => {
                            const rawPhone = seller?.phone || sellerLapak?.phone || '';
                            if (!rawPhone) return '';
                            let p = String(rawPhone).replace(/\D/g, '');
                            if (p.startsWith('0')) p = '62' + p.slice(1);
                            if (!p.startsWith('62')) p = '62' + p;
                            const text = encodeURIComponent('Halo Kak ' + sellerName + ', saya ingin konfirmasi pesanan #' + order.id + ' di UMKM Kemnaker.');
                            return `<a href="https://wa.me/${p}?text=${text}" target="_blank" rel="noopener" class="btn btn-sm btn-gold"><i data-lucide="phone" style="width:15px;height:15px;"></i> WA penjual</a>`;
                        })()}
                    </div>
                </footer>
            </article>
        `;
    };

    return `
        <style>
            .orders-page .order-list { display: flex; flex-direction: column; gap: 14px; }
            .orders-page .order-card { transition: border-color 0.18s ease, box-shadow 0.18s ease; }
            .orders-page .order-card:hover { border-color: var(--line-strong); box-shadow: var(--shadow-md); }
            .orders-page .order-header { gap: 14px; cursor: pointer; }
            .orders-page .order-header__main { flex: 1; min-width: 0; }
            .orders-page .order-header__aside { display: flex; flex: none; align-items: center; gap: 10px; }
            .orders-page .order-id { display: block; }
            .orders-page .order-pay { padding: 3px 9px; font-size: 11px; letter-spacing: 0.04em; }
            .orders-page .order-sub { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 5px; color: var(--muted); font-size: 12px; font-weight: 600; }
            .orders-page .order-sub svg { color: var(--muted-2); }
            .orders-page .order-sub .truncate { max-width: 220px; }
            .orders-page .order-dot { width: 3px; height: 3px; border-radius: 50%; background: var(--line-strong); }
            .orders-page .order-chevron {
                display: inline-flex;
                width: 30px;
                height: 30px;
                align-items: center;
                justify-content: center;
                border: 1px solid var(--line);
                border-radius: 50%;
                background: var(--paper-2);
                color: var(--ink-2);
                transition: transform 0.2s ease, background 0.2s ease, color 0.2s ease;
            }
            .orders-page .order-card.open .order-chevron { transform: rotate(180deg); background: var(--green-soft); color: var(--green); }
            .orders-page .order-line { display: flex; align-items: flex-start; gap: 10px; }
            .orders-page .order-line__no {
                display: flex;
                width: 22px;
                height: 22px;
                flex: none;
                align-items: center;
                justify-content: center;
                margin-top: 1px;
                border-radius: 50%;
                background: var(--bg-deep);
                color: var(--muted);
                font-size: 11.5px;
                font-weight: 800;
            }
            .orders-page .order-line__info { flex: 1; min-width: 0; }
            .orders-page .order-line__name { color: var(--ink); font-size: 13.5px; font-weight: 700; line-height: 1.4; overflow-wrap: anywhere; }
            .orders-page .order-line__meta { margin-top: 1px; color: var(--muted); font-size: 11.5px; font-weight: 600; }
            .orders-page .order-line__price { flex: none; color: var(--ink-2); font-size: 13px; font-weight: 800; white-space: nowrap; }
            .orders-page .order-detail { margin-top: 14px; }
            .orders-page .order-detail-panel { padding: 16px; }
            .orders-page .order-detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 26px; }
            .orders-page .order-detail-title {
                display: block;
                margin-bottom: 8px;
                padding-bottom: 6px;
                border-bottom: 1px dashed var(--line);
                color: var(--ink);
                font-size: 11.5px;
                font-weight: 800;
                letter-spacing: 0.09em;
                text-transform: uppercase;
            }
            .orders-page .order-kv { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; padding: 4px 0; font-size: 12.5px; }
            .orders-page .order-kv > span { flex: none; color: var(--muted); font-weight: 600; }
            .orders-page .order-kv > strong { color: var(--ink); font-weight: 700; text-align: right; overflow-wrap: anywhere; }
            .orders-page .order-qris { margin-top: 12px; padding: 12px; border: 1px solid var(--line); border-radius: var(--radius-md); background: var(--paper); text-align: center; }
            .orders-page .order-qris img { max-height: 150px; margin: 8px auto; border-radius: 10px; object-fit: contain; background: #fff; }
            .orders-page .order-proof { max-height: 110px; margin-top: 6px; border: 1px solid var(--line); border-radius: 10px; object-fit: contain; background: var(--paper); }
            .orders-page .order-footer { flex-wrap: wrap; row-gap: 12px; }
            .orders-page .order-stat { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
            .orders-page .order-label { color: var(--muted-2); font-size: 11px; font-weight: 800; letter-spacing: 0.09em; text-transform: uppercase; }
            .orders-page .order-total { font-family: var(--font-heading); font-size: 20px; font-weight: 600; letter-spacing: -0.02em; line-height: 1.15; color: var(--green); }
            .orders-page .order-eta { color: var(--ink-2); font-size: 13px; font-weight: 700; line-height: 1.35; }
            .orders-page .order-eta--muted { color: var(--muted); font-weight: 600; }
            .orders-page .order-vr { align-self: stretch; width: 1px; margin: 2px 6px; background: var(--line); }
            .orders-page .order-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; margin-left: auto; }
            @media (max-width: 900px) {
                .orders-page .order-vr { display: none; }
            }
            @media (max-width: 640px) {
                .orders-page .page-header { align-items: flex-start; }
                .orders-page .page-header__action { flex-basis: 100%; }
                .orders-page .order-sub { gap: 4px 6px; }
                .orders-page .order-sub svg,
                .orders-page .order-dot { display: none; }
                .orders-page .order-sub .truncate { max-width: 140px; }
                .orders-page .order-status { padding: 3px 9px; font-size: 11px; }
                .orders-page .order-chevron { width: 27px; height: 27px; }
                .orders-page .order-stat + .order-stat { flex: 1 1 auto; min-width: 0; align-items: flex-end; text-align: right; }
                .orders-page .order-eta { overflow-wrap: anywhere; }
            }
            @media (max-width: 720px) {
                .orders-page .order-detail-grid { grid-template-columns: 1fr; gap: 14px; }
                .orders-page .order-actions { width: 100%; margin-left: 0; justify-content: flex-start; }
                .orders-page .order-footer { align-items: flex-start; row-gap: 14px; }
            }
            @media (max-width: 460px) {
                .orders-page .order-sub .truncate { max-width: 130px; }
                .orders-page .order-header__aside { gap: 8px; }
            }
        </style>

        <div class="orders-page container fade-in">
            <header class="page-header">
                <div class="page-header__main">
                    <span class="eyebrow">Riwayat</span>
                    <h1>Pesanan saya</h1>
                    <p class="page-header__description">Pantau status pesanan, cetak nota, dan hubungi penjual kapan pun Anda butuh.</p>
                </div>
                <div class="page-header__action">
                    ${orders.length > 0 ? `<span class="badge badge-gold">${orders.length} pesanan</span>` : ''}
                    <a href="#/products" class="btn btn-secondary btn-sm">
                        <i data-lucide="shopping-bag" style="width:15px;height:15px;"></i> Belanja lagi
                    </a>
                </div>
            </header>

            ${orders.length > 0 ? `
                <div class="order-list">
                    ${orders.sort((a,b)=>b.createdAt-a.createdAt).map((order, index) => renderBuyerOrderRow(order, index)).join('')}
                </div>
            ` : `
                <div class="empty-state">
                    <div class="empty-state-icon">🧾</div>
                    <h3>Belum ada pesanan</h3>
                    <p>Anda belum pernah melakukan pemesanan. Setiap pesanan akan tampil di sini lengkap dengan status dan notanya.</p>
                    <a href="#/" class="btn btn-primary mt-4">
                        Mulai belanja <i data-lucide="arrow-right" style="width:16px;height:16px;"></i>
                    </a>
                </div>
            `}
        </div>
    `;
}

export async function afterRender(params) {
    if (window.lucide) window.lucide.createIcons();

    document.querySelectorAll('.btn-receipt-order').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = e.currentTarget.dataset.id;
            showReceiptModal(id);
        });
    });

    document.querySelectorAll('.btn-confirm-order').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            if(confirm('Apakah Anda yakin telah menerima pesanan ini dengan baik?')) {
                const id = e.target.closest('button').dataset.id;
                await Store.updateOrderStatus(id, 'completed');
                showToast('Pesanan telah diselesaikan!', 'success');
                Router.handleRoute();
            }
        });
    });

    document.querySelectorAll('.btn-cancel-order').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            if(confirm('Apakah Anda yakin ingin membatalkan pesanan ini?')) {
                const id = e.target.closest('button').dataset.id;
                await Store.updateOrderStatus(id, 'cancelled');
                showToast('Pesanan dibatalkan.', 'info');
                Router.handleRoute();
            }
        });
    });

    document.querySelectorAll('.btn-chat-seller-order').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const button = e.target.closest('button');
            const sellerId = button.dataset.sellerid;
            const sellerName = button.dataset.sellername;

            const currentUser = await Auth.getCurrentUser();
            if (!currentUser) {
                showToast('Silakan login terlebih dahulu.', 'error');
                Router.navigate('/login');
                return;
            }
            if (currentUser.id === sellerId) {
                showToast('Anda tidak bisa chat dengan diri sendiri.', 'info');
                return;
            }

            button.disabled = true;
            button.innerHTML = '<i data-lucide="loader" style="width:13px;height:13px;"></i> Membuka...';
            if (window.lucide) window.lucide.createIcons();

            try {
                const chatId = await Store.getOrCreateChatRoom(
                    currentUser.id,
                    currentUser.name,
                    sellerId,
                    sellerName
                );
                Router.navigate('/chat/' + chatId);
            } catch (err) {
                console.error(err);
                showToast('Gagal membuka chat, coba lagi.', 'error');
                button.disabled = false;
                button.innerHTML = '<i data-lucide="message-square" style="width:13px;height:13px;"></i> Chat Penjual';
                if (window.lucide) window.lucide.createIcons();
            }
        });
    });
}
