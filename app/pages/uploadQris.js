import Store from '../store.js?v=24';
import Router from '../router.js?v=24';
import { formatRupiah, showToast, escapeHtml } from '../utils.js?v=24';

export async function render(params) {
    const orderId = params?.orderId || Router.getParams()?.orderId || '';

    if (!orderId) {
        return `
            <div class="container mt-6 mb-10">
                <div class="card mx-auto text-center" style="max-width: 520px; padding: 38px 28px;">
                    <div class="empty-state-icon mx-auto" style="margin: 0 auto 16px;"><i data-lucide="link-2-off" class="w-8 h-8"></i></div>
                    <h2 class="text-2xl" style="margin-bottom: 8px;">Parameter Pesanan Tidak Ditemukan</h2>
                    <p class="text-muted mb-5">Link ini membutuhkan parameter No. Pesanan yang valid dari notifikasi WhatsApp.</p>
                    <a href="#/" class="btn btn-primary">Kembali ke Beranda</a>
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
                    <p class="text-muted mb-5">Pesanan dengan nomor <strong>#${escapeHtml(orderId)}</strong> tidak ditemukan di database.</p>
                    <a href="#/" class="btn btn-primary">Kembali ke Beranda</a>
                </div>
            </div>
        `;
    }

    // Ambil data pembeli jika ada
    let buyerName = 'Pembeli';
    let buyerPhone = '';
    if (order.buyerId) {
        const buyerData = await Store.getUser(order.buyerId);
        if (buyerData) {
            buyerName = buyerData.name || buyerName;
            buyerPhone = buyerData.phone || '';
        }
    }
    // Jika ada nomor kontak di alamat
    if (!buyerPhone && order.address) {
        const match = order.address.match(/(?:08|62)\d{8,13}/);
        if (match) buyerPhone = match[0];
    }

    const buyerInitial = buyerName.trim().charAt(0).toUpperCase() || 'P';
    const items = order.items || [];
    const itemListHtml = items.map((it, idx) => `
        <div class="qris-item">
            <span class="qris-item__num">${idx + 1}</span>
            <span class="qris-item__info">
                <strong>${escapeHtml(it.name)}</strong>
                <small>${it.qty}x @ ${formatRupiah(it.price)}</small>
            </span>
            <span class="qris-item__price">${formatRupiah(it.price * it.qty)}</span>
        </div>
    `).join('');

    const hasPreviousQris = !!order.qrisNominalImage;

    return `
        <style>
            .qris-seller-page { padding: 24px 24px 54px; }
            .qris-seller-page .qris-seller__head,
            .qris-seller-page .qris-steps,
            .qris-seller-page .qris-seller-layout { max-width: 980px; margin-left: auto; margin-right: auto; }
            .qris-seller-page .qris-seller__head { margin-bottom: 18px; }
            .qris-seller-page .page-header__action .badge svg { width: 13px; height: 13px; }
            .qris-seller-page .eyebrow svg { width: 14px; height: 14px; }

            .qris-seller-page .qris-steps {
                display: grid;
                grid-template-columns: repeat(3, minmax(0, 1fr));
                gap: 9px;
                margin-bottom: 20px;
                padding: 0;
                list-style: none;
            }
            .qris-seller-page .qris-steps li {
                display: flex;
                align-items: center;
                gap: 9px;
                min-width: 0;
                padding: 11px 13px;
                border: 1px solid var(--line);
                border-radius: var(--radius-md);
                background: var(--paper);
            }
            .qris-seller-page .qris-steps__num {
                display: inline-flex;
                width: 26px;
                height: 26px;
                flex: none;
                align-items: center;
                justify-content: center;
                border-radius: 50%;
                background: var(--bg-deep);
                color: var(--muted);
                font-size: 12px;
                font-weight: 800;
            }
            .qris-seller-page .qris-steps__num svg { width: 14px; height: 14px; }
            .qris-seller-page .qris-steps strong {
                display: block;
                overflow: hidden;
                color: var(--ink-2);
                font-size: 12.5px;
                font-weight: 800;
                line-height: 1.25;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            .qris-seller-page .qris-steps small {
                display: block;
                overflow: hidden;
                color: var(--muted);
                font-size: 11.5px;
                font-weight: 600;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            .qris-seller-page .qris-steps li.is-done { border-color: var(--green-soft); background: var(--green-wash); }
            .qris-seller-page .qris-steps li.is-done .qris-steps__num { background: var(--green); color: var(--paper); }
            .qris-seller-page .qris-steps li.is-current { border-color: rgba(232, 163, 62, 0.55); background: var(--gold-soft); }
            .qris-seller-page .qris-steps li.is-current .qris-steps__num { background: var(--gold); color: #3b2a10; }
            .qris-seller-page .qris-steps li.is-current strong { color: var(--ink); }

            .qris-seller-page .qris-seller-layout {
                display: grid;
                grid-template-columns: minmax(0, 370px) minmax(0, 1fr);
                gap: 20px;
                align-items: start;
            }

            .qris-seller-page .qris-summary {
                position: sticky;
                top: calc(var(--nav-h) + 18px);
                padding: 22px;
            }
            .qris-seller-page .qris-card-head {
                display: flex;
                align-items: flex-start;
                justify-content: space-between;
                gap: 12px;
                margin-bottom: 14px;
            }
            .qris-seller-page .qris-card-head h2 {
                margin-top: 3px;
                font-family: var(--font-heading);
                font-size: 22px;
                font-weight: 600;
                letter-spacing: -0.02em;
                line-height: 1.2;
            }
            .qris-seller-page .qris-card-head__icon {
                display: inline-flex;
                width: 38px;
                height: 38px;
                flex: none;
                align-items: center;
                justify-content: center;
                border-radius: 11px;
                background: var(--gold-soft);
                color: var(--gold-deep);
            }
            .qris-seller-page .qris-card-head__icon svg { width: 18px; height: 18px; }

            .qris-seller-page .qris-total {
                position: relative;
                overflow: hidden;
                padding: 18px;
                border-radius: var(--radius-lg);
                background: linear-gradient(135deg, var(--green) 0%, var(--green-dark) 100%);
                color: #fbf2df;
                box-shadow: 0 12px 30px rgba(19, 59, 45, 0.18);
            }
            .qris-seller-page .qris-total::after {
                content: '';
                position: absolute;
                top: -54px;
                right: -46px;
                width: 150px;
                height: 150px;
                border-radius: 50%;
                background: rgba(232, 163, 62, 0.17);
            }
            .qris-seller-page .qris-total__label {
                position: relative;
                z-index: 1;
                display: block;
                color: var(--gold-bright);
                font-size: 11.5px;
                font-weight: 800;
                letter-spacing: 0.13em;
                text-transform: uppercase;
            }
            .qris-seller-page .qris-total__value {
                position: relative;
                z-index: 1;
                margin: 3px 0 8px;
                font-family: var(--font-heading);
                font-size: clamp(34px, 4vw, 44px);
                font-weight: 600;
                letter-spacing: -0.035em;
                line-height: 1.08;
                color: #fbf2df;
            }
            .qris-seller-page .qris-total .badge {
                position: relative;
                z-index: 1;
                border: 1px solid rgba(232, 163, 62, 0.35);
                background: rgba(232, 163, 62, 0.16);
                color: var(--gold-bright);
            }
            .qris-seller-page .qris-total__note {
                position: relative;
                z-index: 1;
                margin-top: 9px;
                color: rgba(251, 242, 223, 0.72);
                font-size: 11.5px;
                line-height: 1.45;
            }

            .qris-seller-page .qris-buyer {
                display: flex;
                align-items: center;
                gap: 11px;
                margin-top: 15px;
                padding: 11px 12px;
                border: 1px solid var(--line);
                border-radius: var(--radius-md);
                background: var(--paper-2);
            }
            .qris-seller-page .qris-buyer__avatar {
                display: inline-flex;
                width: 38px;
                height: 38px;
                flex: none;
                align-items: center;
                justify-content: center;
                border-radius: 12px;
                background: var(--green-soft);
                color: var(--green);
                font-family: var(--font-heading);
                font-size: 16px;
                font-weight: 600;
            }
            .qris-seller-page .qris-buyer__info { min-width: 0; }
            .qris-seller-page .qris-buyer__info strong {
                display: block;
                overflow: hidden;
                color: var(--ink);
                font-size: 13px;
                font-weight: 800;
                line-height: 1.3;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            .qris-seller-page .qris-buyer__info span {
                display: block;
                overflow: hidden;
                color: var(--muted);
                font-size: 11px;
                font-weight: 600;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            .qris-seller-page .qris-address {
                display: flex;
                gap: 8px;
                margin-top: 10px;
                padding: 0 2px;
                color: var(--muted);
                font-size: 11.5px;
                line-height: 1.5;
            }
            .qris-seller-page .qris-address svg { width: 14px; height: 14px; flex: none; margin-top: 1px; color: var(--gold-deep); }
            .qris-seller-page .qris-address strong { color: var(--ink-2); font-weight: 700; }

            .qris-seller-page .qris-items-head {
                display: flex;
                align-items: baseline;
                justify-content: space-between;
                gap: 10px;
                margin-bottom: 5px;
            }
            .qris-seller-page .qris-items-head h3 { color: var(--ink); font-size: 13.5px; font-weight: 800; }
            .qris-seller-page .qris-items-head span { color: var(--muted); font-size: 11px; font-weight: 700; }

            .qris-seller-page .qris-items { display: flex; flex-direction: column; }
            .qris-seller-page .qris-item {
                display: flex;
                align-items: center;
                gap: 10px;
                padding: 9px 0;
                border-bottom: 1px dashed var(--line);
            }
            .qris-seller-page .qris-item:last-child { border-bottom: 0; padding-bottom: 2px; }
            .qris-seller-page .qris-item__num {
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
            .qris-seller-page .qris-item__info { flex: 1; min-width: 0; }
            .qris-seller-page .qris-item__info strong {
                display: block;
                overflow: hidden;
                color: var(--ink);
                font-size: 12.5px;
                font-weight: 700;
                line-height: 1.35;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            .qris-seller-page .qris-item__info small { display: block; color: var(--muted); font-size: 11.5px; font-weight: 600; }
            .qris-seller-page .qris-item__price {
                flex: none;
                color: var(--ink-2);
                font-size: 12px;
                font-weight: 800;
                white-space: nowrap;
            }

            .qris-seller-page .qris-upload { padding: 22px; }
            .qris-seller-page .qris-alert {
                display: flex;
                gap: 10px;
                margin-bottom: 14px;
                padding: 11px 13px;
                border: 1px solid rgba(232, 163, 62, 0.45);
                border-radius: var(--radius-md);
                background: var(--gold-soft);
            }
            .qris-seller-page .qris-alert svg { width: 17px; height: 17px; flex: none; margin-top: 1px; color: var(--gold-deep); }
            .qris-seller-page .qris-alert strong { display: block; color: #80561b; font-size: 12px; font-weight: 800; }
            .qris-seller-page .qris-alert p { color: #936018; font-size: 11.5px; line-height: 1.5; }

            .qris-seller-page .qris-drop {
                margin-top: 4px;
                padding: 20px;
                border: 2px dashed var(--line-strong);
                border-radius: var(--radius-lg);
                background: var(--paper-2);
                text-align: center;
                cursor: pointer;
                transition: border-color 0.15s ease, background 0.15s ease, box-shadow 0.15s ease;
            }
            .qris-seller-page .qris-drop:hover {
                border-color: var(--green);
                background: var(--green-wash);
                box-shadow: var(--shadow-glow);
            }
            .qris-seller-page .qris-drop__placeholder {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 5px;
                padding: 6px 4px;
            }
            .qris-seller-page .qris-drop__icon {
                display: flex;
                width: 60px;
                height: 60px;
                align-items: center;
                justify-content: center;
                margin-bottom: 4px;
                border-radius: 50%;
                background: var(--gold-soft);
                color: var(--gold-deep);
            }
            .qris-seller-page .qris-drop__icon svg { width: 27px; height: 27px; }
            .qris-seller-page .qris-drop__placeholder strong {
                color: var(--ink);
                font-family: var(--font-heading);
                font-size: 19px;
                font-weight: 600;
                letter-spacing: -0.02em;
            }
            .qris-seller-page .qris-drop__hint { max-width: 320px; color: var(--muted); font-size: 12px; line-height: 1.5; }
            .qris-seller-page .qris-drop__placeholder .badge { margin-top: 3px; }

            .qris-seller-page .qris-preview { display: block; }
            .qris-seller-page .qris-preview__frame {
                display: inline-block;
                max-width: 100%;
                padding: 9px;
                border: 1px solid var(--line);
                border-radius: var(--radius-md);
                background: var(--paper);
                box-shadow: var(--shadow-sm);
            }
            .qris-seller-page #preview-image {
                display: block;
                max-width: 100%;
                max-height: 270px;
                margin: 0 auto;
                border-radius: 9px;
                object-fit: contain;
            }
            .qris-seller-page .qris-preview__meta {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 9px;
                flex-wrap: wrap;
                margin-top: 11px;
            }
            .qris-seller-page .qris-preview__meta .badge svg { width: 12px; height: 12px; }

            .qris-seller-page .qris-submit { margin-top: 16px; }
            .qris-seller-page .qris-secure {
                display: flex;
                align-items: flex-start;
                justify-content: center;
                gap: 7px;
                margin-top: 11px;
                color: var(--muted);
                font-size: 11.5px;
                line-height: 1.5;
                text-align: center;
            }
            .qris-seller-page .qris-secure svg { width: 13px; height: 13px; flex: none; margin-top: 1px; color: var(--green-2); }

            .qris-seller-page .qris-success {
                display: flex;
                align-items: flex-start;
                gap: 11px;
                margin-top: 14px;
                padding: 13px 14px;
                border: 1px solid var(--green-soft);
                border-radius: var(--radius-md);
                background: var(--green-wash);
                text-align: left;
            }
            .qris-seller-page .qris-success__icon {
                display: inline-flex;
                width: 34px;
                height: 34px;
                flex: none;
                align-items: center;
                justify-content: center;
                border-radius: 50%;
                background: var(--green);
                color: var(--paper);
            }
            .qris-seller-page .qris-success__icon svg { width: 17px; height: 17px; }
            .qris-seller-page .qris-success > div > strong { display: block; color: var(--green-dark); font-size: 13px; font-weight: 800; }
            .qris-seller-page .qris-success p { margin-top: 2px; color: var(--green-2); font-size: 11.5px; line-height: 1.55; }

            @media (max-width: 760px) {
                .qris-seller-page .qris-seller__head { flex-direction: column; align-items: flex-start; }
                .qris-seller-page .qris-seller__head .page-header__action { width: 100%; }
            }

            @media (max-width: 900px) {
                .qris-seller-page .qris-seller-layout { grid-template-columns: minmax(0, 1fr); }
                .qris-seller-page .qris-summary { position: static; }
            }

            @media (max-width: 640px) {
                .qris-seller-page { padding: 16px 16px 34px; }
                .qris-seller-page .qris-steps { gap: 6px; margin-bottom: 14px; }
                .qris-seller-page .qris-steps li { padding: 9px 8px; gap: 7px; }
                .qris-seller-page .qris-steps__num { width: 23px; height: 23px; font-size: 11px; }
                .qris-seller-page .qris-steps strong { font-size: 11.5px; white-space: normal; }
                .qris-seller-page .qris-steps small { display: none; }
                .qris-seller-page .qris-summary,
                .qris-seller-page .qris-upload { padding: 17px; }
                .qris-seller-page .qris-total__value { font-size: 36px; }
                .qris-seller-page .qris-card-head h2 { font-size: 20px; }
                .qris-seller-page .qris-drop { padding: 15px; }
                .qris-seller-page .qris-drop__icon { width: 52px; height: 52px; }
                .qris-seller-page .qris-drop__placeholder strong { font-size: 17px; }
            }
        </style>

        <div class="qris-seller-page container fade-in">
            <div class="page-header qris-seller__head">
                <div class="page-header__main">
                    <span class="eyebrow"><i data-lucide="store"></i> Panel Penjual</span>
                    <h1>Kirim QRIS Nominal</h1>
                    <p class="page-header__description">Buat kode QRIS sebesar total tagihan, unggah gambarnya di sini, lalu pembeli menerima tautan pembayaran lewat WhatsApp.</p>
                </div>
                <div class="page-header__action">
                    <span class="badge badge-gold"><i data-lucide="clock"></i> Menunggu pembayaran</span>
                    <a href="#/dashboard" class="btn btn-outline btn-sm"><i data-lucide="layout-dashboard"></i> Dashboard</a>
                </div>
            </div>

            <ol class="qris-steps" aria-label="Langkah pengiriman QRIS">
                <li class="is-done">
                    <span class="qris-steps__num"><i data-lucide="check"></i></span>
                    <div><strong>Periksa pesanan</strong><small>Nominal &amp; rincian</small></div>
                </li>
                <li class="is-current">
                    <span class="qris-steps__num">2</span>
                    <div><strong>Unggah QRIS</strong><small>Gambar nominal pas</small></div>
                </li>
                <li>
                    <span class="qris-steps__num">3</span>
                    <div><strong>Kirim ke pembeli</strong><small>Otomatis via WhatsApp</small></div>
                </li>
            </ol>

            <div class="qris-seller-layout">
                <!-- Ringkasan Pesanan -->
                <section class="card qris-summary" aria-label="Ringkasan pesanan">
                    <div class="qris-card-head">
                        <div>
                            <span class="eyebrow">Ringkasan pesanan</span>
                            <h2>Tagihan pembeli</h2>
                        </div>
                        <span class="qris-card-head__icon" aria-hidden="true"><i data-lucide="receipt-text"></i></span>
                    </div>

                    <div class="qris-total">
                        <span class="qris-total__label">Total tagihan</span>
                        <div class="qris-total__value">${formatRupiah(order.totalPrice)}</div>
                        <span class="badge">Nominal pas</span>
                        <p class="qris-total__note">Buat kode QRIS di m-Banking / aplikasi pembayaran sebesar nominal ini.</p>
                    </div>

                    <div class="qris-buyer">
                        <span class="qris-buyer__avatar" aria-hidden="true">${escapeHtml(buyerInitial)}</span>
                        <span class="qris-buyer__info">
                            <strong>${escapeHtml(buyerName)}</strong>
                            <span>${buyerPhone ? escapeHtml(buyerPhone) : 'Pembeli UMKM Kemnaker'}</span>
                        </span>
                    </div>

                    <div class="qris-address">
                        <i data-lucide="map-pin"></i>
                        <span><strong>Antar ke:</strong> ${escapeHtml(order.address || '-')}</span>
                    </div>

                    <div class="divider" style="margin: 14px 0 11px;"></div>

                    <div class="qris-items-head">
                        <h3>Rincian item</h3>
                        <span class="badge badge-outline">#${escapeHtml(order.id)}</span>
                    </div>
                    <div class="qris-items">
                        ${itemListHtml || '<p class="text-xs text-muted" style="padding: 6px 0;">Tidak ada rincian item.</p>'}
                    </div>
                </section>

                <!-- Unggah QRIS -->
                <section class="card qris-upload" aria-label="Unggah gambar QRIS">
                    <div class="qris-card-head">
                        <div>
                            <span class="eyebrow">Langkah 2 dari 3</span>
                            <h2>Unggah gambar QRIS</h2>
                        </div>
                        <span class="qris-card-head__icon" aria-hidden="true"><i data-lucide="qr-code"></i></span>
                    </div>

                    ${hasPreviousQris ? `
                        <div class="qris-alert">
                            <i data-lucide="alert-circle"></i>
                            <div>
                                <strong>QRIS nominal sudah pernah dikirim</strong>
                                <p>Mengirim ulang akan memperbarui dan mengirimkan QRIS baru ke WhatsApp pembeli serta tim TerasMOWI.</p>
                            </div>
                        </div>
                    ` : ''}

                    <div id="drop-area" class="qris-drop" role="button" tabindex="0" aria-label="Pilih atau foto gambar QRIS">
                        <input type="file" id="input-qris-image" accept="image/*" style="display: none;">
                        <div id="placeholder-upload" class="qris-drop__placeholder">
                            <span class="qris-drop__icon" aria-hidden="true"><i data-lucide="image-plus"></i></span>
                            <strong>Pilih foto QRIS</strong>
                            <span class="qris-drop__hint">Ketuk area ini untuk membuka galeri atau kamera ponsel Anda.</span>
                            <span class="badge badge-outline">JPG / PNG · maks 5 MB</span>
                        </div>
                        <div id="preview-container" class="qris-preview" style="display: none;">
                            <div class="qris-preview__frame">
                                <img id="preview-image" src="" alt="Pratinjau QRIS nominal">
                            </div>
                            <div class="qris-preview__meta">
                                <span class="badge badge-green"><i data-lucide="check"></i> Gambar siap dikirim</span>
                                <button type="button" id="btn-reselect" class="btn btn-sm btn-outline">
                                    <i data-lucide="refresh-cw"></i> Ganti gambar
                                </button>
                            </div>
                        </div>
                    </div>

                    <button type="button" id="btn-submit-qris" class="btn btn-primary btn-lg btn-block qris-submit" disabled>
                        <i data-lucide="send"></i> Kirim QRIS ke Pembeli &amp; Tim
                    </button>

                    <p class="qris-secure">
                        <i data-lucide="shield-check"></i>
                        Notifikasi dan tautan QRIS dikirim otomatis ke WhatsApp pembeli dan tim TerasMOWI setelah gambar tersimpan.
                    </p>

                    <div id="status-result" style="display: none;"></div>
                </section>
            </div>
        </div>
    `;
}

export async function afterRender(params) {
    const orderId = params?.orderId || Router.getParams()?.orderId || '';
    if (!orderId) return;

    const order = await Store.getOrder(orderId);
    if (!order) return;

    const dropArea = document.getElementById('drop-area');
    const inputQris = document.getElementById('input-qris-image');
    const placeholder = document.getElementById('placeholder-upload');
    const previewContainer = document.getElementById('preview-container');
    const previewImg = document.getElementById('preview-image');
    const btnReselect = document.getElementById('btn-reselect');
    const btnSubmit = document.getElementById('btn-submit-qris');
    const statusResult = document.getElementById('status-result');

    let compressedBase64 = null;

    dropArea?.addEventListener('click', (e) => {
        if (e.target !== btnReselect) {
            inputQris.click();
        }
    });

    btnReselect?.addEventListener('click', (e) => {
        e.stopPropagation();
        inputQris.click();
    });

    // Helper resize image to max 900px and compress to jpeg
    const compressImage = (file) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    let width = img.width;
                    let height = img.height;
                    const maxDim = 900;

                    if (width > maxDim || height > maxDim) {
                        if (width > height) {
                            height = Math.round((height * maxDim) / width);
                            width = maxDim;
                        } else {
                            width = Math.round((width * maxDim) / height);
                            height = maxDim;
                        }
                    }

                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);

                    const base64 = canvas.toDataURL('image/jpeg', 0.85);
                    resolve(base64);
                };
                img.onerror = reject;
                img.src = event.target.result;
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    };

    inputQris?.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            showToast('Memproses gambar...', 'info');
            compressedBase64 = await compressImage(file);

            previewImg.src = compressedBase64;
            placeholder.style.display = 'none';
            previewContainer.style.display = 'block';
            btnSubmit.disabled = false;
            btnSubmit.style.opacity = '1';
        } catch (err) {
            console.error('Error reading image:', err);
            showToast('Gagal memproses gambar. Gunakan format JPG/PNG.', 'error');
        }
    });

    btnSubmit?.addEventListener('click', async () => {
        if (!compressedBase64) {
            showToast('Silakan pilih gambar QRIS terlebih dahulu', 'warning');
            return;
        }

        btnSubmit.disabled = true;
        btnSubmit.innerHTML = `<span style="display:inline-block; animation:spin 1s linear infinite; margin-right:8px;">⏳</span> Mengirim notifikasi WA...`;

        try {
            // 1. Simpan ke Firestore
            await Store.updateOrder(orderId, {
                qrisNominalImage: compressedBase64,
                qrisNominalSentAt: new Date().toISOString()
            });

            // 2. Ambil data pembeli
            let buyerName = 'Pembeli';
            let buyerPhone = '';
            if (order.buyerId) {
                const buyerData = await Store.getUser(order.buyerId);
                if (buyerData) {
                    buyerName = buyerData.name || buyerName;
                    buyerPhone = buyerData.phone || '';
                }
            }
            if (!buyerPhone && order.address) {
                const match = order.address.match(/(?:08|62)\d{8,13}/);
                if (match) buyerPhone = match[0];
            }

            const formatWAPhone = (rawPhone) => {
                let p = String(rawPhone || '').replace(/\D/g, '');
                if (p.startsWith('0')) p = '62' + p.slice(1);
                if (!p.startsWith('62')) p = '62' + p;
                return p;
            };

            const EVOLUTION_URL = 'https://projection-everything-solve-gods.trycloudflare.com';
            const EVOLUTION_APIKEY = 'cilebut-ONE.server:2026';
            const EVOLUTION_INSTANCE = 'umkm-kemnaker';

            const cleanBase64 = compressedBase64.includes(',') ? compressedBase64.split(',')[1] : compressedBase64;
            const totalPriceFormatted = formatRupiah(order.totalPrice);

            const sendTextWithTimeout = async (targetPhone, textMessage) => {
                const p = formatWAPhone(targetPhone);
                const controller = new AbortController();
                const timer = setTimeout(() => controller.abort(), 15000);
                try {
                    const res = await fetch(`${EVOLUTION_URL}/message/sendText/${EVOLUTION_INSTANCE}`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'apikey': EVOLUTION_APIKEY
                        },
                        body: JSON.stringify({
                            number: p,
                            textMessage: {
                                text: textMessage
                            }
                        }),
                        signal: controller.signal
                    });
                    clearTimeout(timer);
                    return res;
                } catch (e) {
                    clearTimeout(timer);
                    console.warn(`Gagal mengirim WA text ke ${p}:`, e);
                    return null;
                }
            };

            const sleep = (ms) => new Promise(r => setTimeout(r, ms));

            // A. Kirim notifikasi teks resmi dengan tautan QRIS ke WhatsApp Pembeli
            if (buyerPhone) {
                const buyerMessage = 
`📱 *QRIS PEMBAYARAN - TERASMOWI*
━━━━━━━━━━━━━━━━━━━━
📋 *No. Pesanan:* ${orderId}
💰 *Total Tagihan Pas:* *${totalPriceFormatted}*

Halo Kak *${buyerName}*, kode QRIS tagihan pas untuk pesanan Kakak telah siap.

Silakan klik tautan resmi di bawah ini untuk melihat dan scan kode QRIS:
👉 https://umkm-kemnaker.vercel.app/#/bayar-qris?orderId=${orderId}

Setelah melakukan pembayaran via m-Banking atau E-Wallet, pesanan Kakak akan segera diantar.

Pantau status pesanan Kakak:
🔗 https://umkm-kemnaker.vercel.app/#/orders

Terima kasih banyak sudah jajan di TerasMOWI! 🙏`;

                await sendTextWithTimeout(buyerPhone, buyerMessage);
                await sleep(3000);
            }

            // B. Kirim notifikasi konfirmasi teks ke 3 Nomor Tim TerasMOWI
            const terasMOWIPhones = ['6285781335527', '6281289004462', '6289658107313'];
            const teamMessage = 
`✅ *QRIS NOMINAL BERHASIL DIKIRIM KE PEMBELI!*
━━━━━━━━━━━━━━━━━━━━
📋 *No. Pesanan:* ${orderId}
👤 *Pembeli:* ${buyerName} ${buyerPhone ? `(${buyerPhone})` : ''}
💰 *Total Nominal:* *${totalPriceFormatted}*

Tautan QRIS Pembeli:
👉 https://umkm-kemnaker.vercel.app/#/bayar-qris?orderId=${orderId}

Mohon pantau mutasi m-banking & siapkan pesanannya! 👍
Pantau pesanan di dashboard:
🔗 https://umkm-kemnaker.vercel.app/#/dashboard`;

            for (const phone of terasMOWIPhones) {
                await sendTextWithTimeout(phone, teamMessage);
                await sleep(3000);
            }

            showToast('QRIS nominal berhasil dikirim ke Pembeli & Tim!', 'success');
            btnSubmit.innerHTML = `✅ Berhasil Terkirim!`;
            btnSubmit.style.background = 'var(--green-2)';
            btnSubmit.style.opacity = '1';

            statusResult.style.display = 'block';
            statusResult.innerHTML = `
                <div class="qris-success">
                    <span class="qris-success__icon"><i data-lucide="check-check"></i></span>
                    <div>
                        <strong>Sukses terkirim!</strong>
                        <p>Notifikasi teks dan tautan QRIS nominal telah dikirim ke WhatsApp pembeli <strong>${escapeHtml(buyerName)}</strong> dan 3 nomor WhatsApp tim TerasMOWI.</p>
                    </div>
                </div>
            `;
            if (window.lucide) window.lucide.createIcons();
        } catch (err) {
            console.error('Error sending QRIS:', err);
            showToast('Terjadi kesalahan: ' + err.message, 'error');
            btnSubmit.disabled = false;
            btnSubmit.innerHTML = `<i data-lucide="send"></i> Kirim QRIS ke Pembeli &amp; Tim`;
            if (window.lucide) window.lucide.createIcons();
        }
    });
}
