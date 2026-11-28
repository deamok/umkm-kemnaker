import Store from '../store.js?v=24';
import Router from '../router.js?v=24';
import { formatRupiah, escapeHtml } from '../utils.js?v=24';

export async function render(params) {
    const orderId = params?.orderId || Router.getParams()?.orderId || '';

    if (!orderId) {
        return `
            <div class="container mt-6 mb-10">
                <div class="card mx-auto text-center" style="max-width: 520px; padding: 38px 28px;">
                    <div class="empty-state-icon mx-auto" style="margin: 0 auto 16px;"><i data-lucide="link-2-off" class="w-8 h-8"></i></div>
                    <h2 class="text-2xl" style="margin-bottom: 8px;">Parameter Pesanan Tidak Ditemukan</h2>
                    <p class="text-muted mb-5">Link ini membutuhkan No. Pesanan yang valid dari WhatsApp.</p>
                    <a href="#/orders" class="btn btn-primary">Ke Halaman Pesanan</a>
                </div>
            </div>
        `;
    }

    const order = await Store.getOrder(orderId);
    if (!order) {
        return `
            <div class="container mt-6 mb-10">
                <div class="card mx-auto text-center" style="max-width: 520px; padding: 38px 28px;">
                    <div class="empty-state-icon mx-auto" style="margin: 0 auto 16px;"><i data-lucide="search-x" class="w-8 h-8"></i></div>
                    <h2 class="text-2xl" style="margin-bottom: 8px;">Pesanan Tidak Ditemukan</h2>
                    <p class="text-muted mb-5">Pesanan <strong>#${escapeHtml(orderId)}</strong> tidak ditemukan.</p>
                    <a href="#/orders" class="btn btn-primary">Ke Halaman Pesanan</a>
                </div>
            </div>
        `;
    }

    const qrisImage = order.qrisNominalImage || '';
    const items = order.items || [];
    const itemListHtml = items.map((it, idx) => `
        <div class="bayar-item">
            <span class="bayar-item__num">${idx + 1}</span>
            <span class="bayar-item__info">
                <strong>${escapeHtml(it.name)}</strong>
                <small>${it.qty}x @ ${formatRupiah(it.price)}</small>
            </span>
            <span class="bayar-item__price">${formatRupiah(it.price * it.qty)}</span>
        </div>
    `).join('');

    return `
        <style>
            .bayar-page { padding: 24px 24px 54px; }
            .bayar-page .bayar-page__head,
            .bayar-page .bayar-layout { max-width: 1040px; margin-left: auto; margin-right: auto; }
            .bayar-page .bayar-page__head { margin-bottom: 20px; }
            .bayar-page .page-header__action .badge svg { width: 13px; height: 13px; }
            .bayar-page .eyebrow svg { width: 14px; height: 14px; }

            .bayar-page .bayar-layout {
                display: grid;
                grid-template-columns: minmax(0, 430px) minmax(0, 1fr);
                gap: 20px;
                align-items: start;
            }

            .bayar-page .bayar-card { padding: 20px; }
            .bayar-page .bayar-total {
                position: relative;
                overflow: hidden;
                padding: 19px 18px;
                border-radius: var(--radius-lg);
                background: linear-gradient(135deg, var(--green) 0%, var(--green-dark) 100%);
                color: #fbf2df;
                box-shadow: 0 14px 34px rgba(19, 59, 45, 0.2);
            }
            .bayar-page .bayar-total::after {
                content: '';
                position: absolute;
                top: -58px;
                right: -48px;
                width: 170px;
                height: 170px;
                border-radius: 50%;
                background: rgba(232, 163, 62, 0.16);
            }
            .bayar-page .bayar-total__top {
                position: relative;
                z-index: 1;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
            }
            .bayar-page .bayar-total__label {
                color: var(--gold-bright);
                font-size: 11.5px;
                font-weight: 800;
                letter-spacing: 0.14em;
                text-transform: uppercase;
            }
            .bayar-page .bayar-total .badge {
                border: 1px solid rgba(232, 163, 62, 0.35);
                background: rgba(232, 163, 62, 0.16);
                color: var(--gold-bright);
                font-size: 11px;
            }
            .bayar-page .bayar-total__value {
                position: relative;
                z-index: 1;
                margin: 7px 0 5px;
                font-family: var(--font-heading);
                font-size: clamp(40px, 5vw, 50px);
                font-weight: 600;
                letter-spacing: -0.04em;
                line-height: 1.02;
                color: #fbf2df;
            }
            .bayar-page .bayar-total__order {
                position: relative;
                z-index: 1;
                color: rgba(251, 242, 223, 0.74);
                font-size: 11.5px;
                font-weight: 600;
            }
            .bayar-page .bayar-total__order strong { color: #fbf2df; font-weight: 800; letter-spacing: 0.02em; }

            .bayar-page .bayar-qr { margin-top: 18px; }
            .bayar-page .bayar-qr__head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                margin-bottom: 10px;
            }
            .bayar-page .bayar-qr__head span {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                color: var(--ink);
                font-size: 12.5px;
                font-weight: 800;
            }
            .bayar-page .bayar-qr__head svg { width: 15px; height: 15px; color: var(--green); }

            .bayar-page .bayar-qr__frame {
                position: relative;
                padding: 13px;
                border: 1px solid var(--line);
                border-radius: var(--radius-xl);
                background: var(--paper);
                box-shadow: var(--shadow-md);
            }
            .bayar-page .bayar-qr__frame::before,
            .bayar-page .bayar-qr__frame::after {
                content: '';
                position: absolute;
                width: 22px;
                height: 22px;
                border: 2.5px solid var(--gold);
                border-radius: 6px;
                pointer-events: none;
            }
            .bayar-page .bayar-qr__frame::before {
                top: 7px;
                left: 7px;
                border-right: 0;
                border-bottom: 0;
            }
            .bayar-page .bayar-qr__frame::after {
                right: 7px;
                bottom: 7px;
                border-top: 0;
                border-left: 0;
            }
            .bayar-page #qris-image-view {
                display: block;
                width: 100%;
                max-height: 340px;
                margin: 0 auto;
                border-radius: 12px;
                object-fit: contain;
                background: var(--paper);
            }
            .bayar-page .bayar-qr__hint {
                margin: 10px 2px 12px;
                color: var(--muted);
                font-size: 11.5px;
                line-height: 1.5;
                text-align: center;
            }
            .bayar-page .bayar-qr__hint strong { color: var(--ink-2); }
            .bayar-page .bayar-qr .btn-gold { width: 100%; }

            .bayar-page .bayar-qr__frame--empty {
                display: flex;
                min-height: 280px;
                align-items: center;
                justify-content: center;
                border-style: dashed;
                border-color: var(--line-strong);
                background: var(--paper-2);
                box-shadow: none;
            }
            .bayar-page .bayar-qr__frame--empty::before,
            .bayar-page .bayar-qr__frame--empty::after { display: none; }
            .bayar-page .bayar-qr__empty {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 6px;
                padding: 16px;
                text-align: center;
            }
            .bayar-page .bayar-qr__empty-icon {
                display: flex;
                width: 58px;
                height: 58px;
                align-items: center;
                justify-content: center;
                margin-bottom: 3px;
                border-radius: 50%;
                background: var(--gold-soft);
                color: var(--gold-deep);
            }
            .bayar-page .bayar-qr__empty-icon svg { width: 26px; height: 26px; }
            .bayar-page .bayar-qr__empty strong {
                font-family: var(--font-heading);
                font-size: 19px;
                font-weight: 600;
                letter-spacing: -0.02em;
            }
            .bayar-page .bayar-qr__empty p { max-width: 300px; color: var(--muted); font-size: 11.5px; line-height: 1.55; }

            .bayar-page .bayar-card__note {
                display: flex;
                align-items: flex-start;
                gap: 7px;
                margin-top: 14px;
                padding-top: 12px;
                border-top: 1px dashed var(--line);
                color: var(--muted);
                font-size: 11.5px;
                line-height: 1.5;
            }
            .bayar-page .bayar-card__note svg { width: 13px; height: 13px; flex: none; margin-top: 1px; color: var(--green-2); }

            .bayar-page .bayar-side { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
            .bayar-page .bayar-guide,
            .bayar-page .bayar-detail { padding: 19px 20px; }
            .bayar-page .bayar-side__head { margin-bottom: 12px; }
            .bayar-page .bayar-side__title {
                margin-top: 2px;
                font-family: var(--font-heading);
                font-size: 21px;
                font-weight: 600;
                letter-spacing: -0.025em;
                line-height: 1.2;
            }

            .bayar-page .bayar-guide__list { display: flex; flex-direction: column; }
            .bayar-page .bayar-guide__list li {
                display: flex;
                gap: 10px;
                padding: 8px 0;
                border-bottom: 1px dashed var(--line);
            }
            .bayar-page .bayar-guide__list li:last-child { border-bottom: 0; padding-bottom: 2px; }
            .bayar-page .bayar-guide__num {
                display: inline-flex;
                width: 24px;
                height: 24px;
                flex: none;
                align-items: center;
                justify-content: center;
                border-radius: 50%;
                background: var(--green-soft);
                color: var(--green);
                font-size: 11px;
                font-weight: 800;
            }
            .bayar-page .bayar-guide__list > li > div > strong {
                display: block;
                color: var(--ink);
                font-size: 12.5px;
                font-weight: 800;
                line-height: 1.35;
            }
            .bayar-page .bayar-guide__list p { margin-top: 1px; color: var(--muted); font-size: 11px; line-height: 1.45; }

            .bayar-page .bayar-detail__items { display: flex; flex-direction: column; }
            .bayar-page .bayar-item {
                display: flex;
                align-items: center;
                gap: 10px;
                padding: 8px 0;
                border-bottom: 1px dashed var(--line);
            }
            .bayar-page .bayar-item:last-child { border-bottom: 0; }
            .bayar-page .bayar-item__num {
                display: inline-flex;
                width: 23px;
                height: 23px;
                flex: none;
                align-items: center;
                justify-content: center;
                border-radius: 8px;
                background: var(--gold-soft);
                color: var(--gold-deep);
                font-size: 11.5px;
                font-weight: 800;
            }
            .bayar-page .bayar-item__info { flex: 1; min-width: 0; }
            .bayar-page .bayar-item__info strong {
                display: block;
                overflow: hidden;
                color: var(--ink);
                font-size: 12.5px;
                font-weight: 700;
                line-height: 1.35;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            .bayar-page .bayar-item__info small { display: block; color: var(--muted); font-size: 11.5px; font-weight: 600; }
            .bayar-page .bayar-item__price { flex: none; color: var(--ink-2); font-size: 12px; font-weight: 800; white-space: nowrap; }

            .bayar-page .bayar-detail__total {
                display: flex;
                align-items: baseline;
                justify-content: space-between;
                gap: 12px;
                padding-top: 11px;
                border-top: 1px solid var(--line);
            }
            .bayar-page .bayar-detail__total span { color: var(--muted); font-size: 12px; font-weight: 700; }
            .bayar-page .bayar-detail__total strong {
                font-family: var(--font-heading);
                font-size: 22px;
                font-weight: 600;
                letter-spacing: -0.02em;
                color: var(--green);
            }
            .bayar-page .bayar-detail__address {
                display: flex;
                gap: 8px;
                margin-top: 12px;
                padding: 10px 11px;
                border: 1px solid var(--line);
                border-radius: var(--radius-sm);
                background: var(--paper-2);
                color: var(--muted);
                font-size: 11px;
                line-height: 1.5;
            }
            .bayar-page .bayar-detail__address svg { width: 14px; height: 14px; flex: none; margin-top: 1px; color: var(--gold-deep); }
            .bayar-page .bayar-detail__address strong { color: var(--ink-2); font-weight: 700; }

            .bayar-page .bayar-actions { display: flex; flex-direction: column; gap: 9px; }

            @media (max-width: 760px) {
                .bayar-page .bayar-page__head { flex-direction: column; align-items: flex-start; }
                .bayar-page .bayar-page__head .page-header__action { width: 100%; }
            }

            @media (max-width: 900px) {
                .bayar-page .bayar-layout { grid-template-columns: minmax(0, 1fr); max-width: 560px; }
            }

            @media (max-width: 640px) {
                .bayar-page { padding: 16px 16px 34px; }
                .bayar-page .bayar-card { padding: 15px; }
                .bayar-page .bayar-total { padding: 16px; }
                .bayar-page .bayar-total__value { font-size: 40px; }
                .bayar-page .bayar-qr__frame { padding: 10px; border-radius: var(--radius-lg); }
                .bayar-page .bayar-guide,
                .bayar-page .bayar-detail { padding: 16px; }
                .bayar-page .bayar-side__title { font-size: 20px; }
            }
        </style>

        <div class="bayar-page container fade-in">
            <div class="page-header bayar-page__head">
                <div class="page-header__main">
                    <span class="eyebrow"><i data-lucide="qr-code"></i> Pembayaran QRIS</span>
                    <h1>Bayar Pesanan</h1>
                    <p class="page-header__description">Scan kode QRIS dengan nominal pas, lalu selesaikan pembayaran dari aplikasi m-Banking atau e-wallet Anda.</p>
                </div>
                <div class="page-header__action">
                    <a href="#/orders" class="btn btn-outline btn-sm"><i data-lucide="receipt-text"></i> Pesanan Saya</a>
                </div>
            </div>

            <div class="bayar-layout">
                <!-- Kartu pembayaran -->
                <section class="card bayar-card" aria-label="Kartu pembayaran QRIS">
                    <div class="bayar-total">
                        <div class="bayar-total__top">
                            <span class="bayar-total__label">Total tagihan</span>
                            <span class="badge">Nominal pas</span>
                        </div>
                        <div class="bayar-total__value">${formatRupiah(order.totalPrice)}</div>
                        <div class="bayar-total__order">No. Pesanan <strong>#${escapeHtml(order.id)}</strong></div>
                    </div>

                    <div class="bayar-qr">
                        <div class="bayar-qr__head">
                            <span><i data-lucide="scan-line"></i> Scan kode QRIS</span>
                            <span class="badge badge-outline">QRIS</span>
                        </div>

                        ${qrisImage ? `
                            <div class="bayar-qr__frame">
                                <img id="qris-image-view" src="${qrisImage}" alt="QRIS Tagihan Pas ${escapeHtml(order.id)}">
                            </div>
                            <p class="bayar-qr__hint">Nominal sudah terkunci di <strong>${formatRupiah(order.totalPrice)}</strong>. Jangan ubah nominal saat membayar.</p>
                            <a id="btn-download-qris" href="${qrisImage}" download="QRIS_${escapeHtml(order.id)}.jpg" class="btn btn-gold">
                                <i data-lucide="download"></i> Unduh Gambar QRIS
                            </a>
                        ` : `
                            <div class="bayar-qr__frame bayar-qr__frame--empty">
                                <div class="bayar-qr__empty">
                                    <span class="bayar-qr__empty-icon"><i data-lucide="clock"></i></span>
                                    <strong>QRIS sedang disiapkan</strong>
                                    <p>Penjual sedang membuat kode QRIS nominal pas. Muat ulang halaman ini beberapa saat lagi.</p>
                                </div>
                            </div>
                        `}
                    </div>

                    <p class="bayar-card__note">
                        <i data-lucide="shield-check"></i>
                        Pembayaran diverifikasi penjual dari mutasi m-Banking. Simpan bukti bayar sampai pesanan diterima.
                    </p>
                </section>

                <!-- Panduan, rincian, navigasi -->
                <aside class="bayar-side">
                    <section class="card bayar-guide" aria-label="Panduan pembayaran">
                        <div class="bayar-side__head">
                            <span class="eyebrow">Panduan</span>
                            <h2 class="bayar-side__title">Cara membayar</h2>
                        </div>
                        <ol class="bayar-guide__list">
                            <li>
                                <span class="bayar-guide__num">1</span>
                                <div>
                                    <strong>Buka m-Banking atau e-wallet</strong>
                                    <p>BCA, Mandiri, BRI, BNI, GoPay, OVO, DANA, atau ShopeePay.</p>
                                </div>
                            </li>
                            <li>
                                <span class="bayar-guide__num">2</span>
                                <div>
                                    <strong>Pilih menu Scan / Bayar QRIS</strong>
                                    <p>Biasanya ada di halaman utama aplikasi pembayaran.</p>
                                </div>
                            </li>
                            <li>
                                <span class="bayar-guide__num">3</span>
                                <div>
                                    <strong>Arahkan kamera ke kode QRIS</strong>
                                    <p>Atau pilih gambar QRIS yang sudah Anda unduh.</p>
                                </div>
                            </li>
                            <li>
                                <span class="bayar-guide__num">4</span>
                                <div>
                                    <strong>Pastikan penerima &amp; nominal</strong>
                                    <p>Nama penerima <strong>TerasMOWI</strong>, nominal <strong>${formatRupiah(order.totalPrice)}</strong>.</p>
                                </div>
                            </li>
                            <li>
                                <span class="bayar-guide__num">5</span>
                                <div>
                                    <strong>Selesaikan pembayaran</strong>
                                    <p>Pesanan Anda akan segera disiapkan oleh penjual.</p>
                                </div>
                            </li>
                        </ol>
                    </section>

                    <section class="card bayar-detail" aria-label="Rincian pesanan">
                        <div class="bayar-side__head">
                            <span class="eyebrow">Rincian</span>
                            <h2 class="bayar-side__title">Pesanan #${escapeHtml(order.id)}</h2>
                        </div>

                        <div class="bayar-detail__items">
                            ${itemListHtml || '<p class="text-xs text-muted" style="padding: 4px 0 10px;">Tidak ada rincian item.</p>'}
                        </div>

                        <div class="bayar-detail__total">
                            <span>Total tagihan</span>
                            <strong>${formatRupiah(order.totalPrice)}</strong>
                        </div>

                        <div class="bayar-detail__address">
                            <i data-lucide="map-pin"></i>
                            <span><strong>Pengantaran:</strong> ${escapeHtml(order.address || '-')}</span>
                        </div>
                    </section>

                    <div class="bayar-actions">
                        <a href="#/orders" class="btn btn-primary btn-block">
                            <i data-lucide="receipt-text"></i> Lihat Semua Pesanan Saya
                        </a>
                        <a href="#/" class="btn btn-outline btn-block">
                            <i data-lucide="home"></i> Kembali ke Beranda
                        </a>
                    </div>
                </aside>
            </div>
        </div>
    `;
}

export async function afterRender() {
    if (window.lucide) {
        window.lucide.createIcons();
    }
}
