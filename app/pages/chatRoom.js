import Store from '../store.js?v=24';
import Auth from '../auth.js?v=24';
import Router from '../router.js?v=24';
import { escapeHtml } from '../utils.js?v=24';

export async function render(params) {
    const chatId = params.id;
    const user = await Auth.getCurrentUser();
    if (!user) {
        setTimeout(() => Router.navigate('/login'), 0);
        return `<div class="container text-center mt-5"><p>Mengarahkan ke halaman login...</p></div>`;
    }

    const chatRoom = await Store.getChatRoom(chatId);
    if (!chatRoom) {
        return `
            <div class="container mt-6 mb-10">
                <div class="card mx-auto text-center" style="max-width: 520px; padding: 38px 28px;">
                    <div class="empty-state-icon mx-auto" style="margin: 0 auto 16px;"><i data-lucide="message-circle-off" class="w-8 h-8"></i></div>
                    <h2 class="text-2xl" style="margin-bottom: 8px;">Ruang obrolan tidak ditemukan</h2>
                    <p class="text-muted mb-5">Percakapan mungkin sudah dihapus atau tautannya tidak lagi berlaku.</p>
                    <a href="#/chats" class="btn btn-primary">Kembali ke Kotak Masuk</a>
                </div>
            </div>
        `;
    }

    const isBuyer = chatRoom.buyerId === user.id;
    const otherName = (isBuyer ? chatRoom.sellerName : chatRoom.buyerName) || 'Pengguna';
    const roleLabel = isBuyer ? 'Penjual' : 'Pembeli';
    const initial = otherName.trim().charAt(0).toUpperCase() || '?';

    return `
        <style>
            .chat-room-page {
                display: block;
                height: auto;
                min-height: 0;
                padding: 22px 24px 44px;
            }
            .chat-room-page .chat-layout {
                display: grid;
                grid-template-columns: minmax(0, 1fr) 296px;
                gap: 18px;
                max-width: 1080px;
                margin: 0 auto;
                align-items: start;
            }
            .chat-room-page .chat-shell {
                display: flex;
                flex-direction: column;
                height: clamp(500px, calc(100dvh - 230px), 720px);
                padding: 0;
                overflow: hidden;
                border-radius: var(--radius-xl);
                background: var(--paper);
            }

            .chat-room-page .chat-header {
                display: flex;
                align-items: center;
                gap: 11px;
                padding: 13px 16px;
                border-bottom: 1px solid var(--line);
                background: linear-gradient(135deg, var(--paper-2), var(--paper));
            }
            .chat-room-page .chat-back {
                flex: none;
                border: 1px solid var(--line);
                border-radius: 50%;
                background: var(--paper);
            }
            .chat-room-page .chat-header__avatar {
                display: inline-flex;
                width: 42px;
                height: 42px;
                flex: none;
                align-items: center;
                justify-content: center;
                border-radius: 14px;
                background: var(--green);
                color: var(--paper);
                font-family: var(--font-heading);
                font-size: 19px;
                font-weight: 600;
            }
            .chat-room-page .chat-header__meta { flex: 1; min-width: 0; }
            .chat-room-page .chat-header__name {
                overflow: hidden;
                font-family: var(--font-heading);
                font-size: 18px;
                font-weight: 600;
                letter-spacing: -0.02em;
                line-height: 1.25;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            .chat-room-page .chat-header__status {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                color: var(--muted);
                font-size: 11.5px;
                font-weight: 600;
            }
            .chat-room-page .chat-header__dot {
                width: 6px;
                height: 6px;
                border-radius: 50%;
                background: var(--green-2);
                box-shadow: 0 0 0 3px var(--green-soft);
            }
            .chat-room-page .chat-header__badge {
                flex: none;
                font-size: 11.5px;
            }

            .chat-room-page .chat-messages {
                flex: 1 1 auto;
                min-height: 0;
                display: flex;
                flex-direction: column;
                gap: 13px;
                padding: 20px 18px;
                overflow-y: auto;
                background:
                    radial-gradient(circle at 12% 8%, rgba(232, 163, 62, 0.07), transparent 20rem),
                    radial-gradient(circle at 92% 92%, rgba(31, 90, 66, 0.06), transparent 18rem),
                    var(--paper-2);
            }
            .chat-room-page .chat-messages::before { content: ''; margin-top: auto; }

            .chat-room-page .message-row { display: flex; width: 100%; }
            .chat-room-page .message-row.is-mine { justify-content: flex-end; }

            .chat-room-page .message-bubble {
                max-width: min(78%, 520px);
                padding: 10px 13px 8px;
                border-radius: 16px 16px 16px 5px;
                box-shadow: var(--shadow-sm);
            }
            .chat-room-page .message-bubble.mine {
                margin-left: auto;
                border-radius: 16px 16px 5px 16px;
            }
            .chat-room-page .message-text {
                margin: 0;
                font-size: 13.5px;
                line-height: 1.55;
                overflow-wrap: anywhere;
                white-space: pre-wrap;
            }
            .chat-room-page .message-time {
                display: block;
                margin-top: 4px;
                text-align: right;
                font-size: 11px;
                font-weight: 600;
                opacity: 0.62;
                letter-spacing: 0.02em;
            }

            .chat-room-page .chat-product {
                display: flex;
                align-items: center;
                gap: 9px;
                min-width: 200px;
                margin-bottom: 8px;
                padding: 8px 9px;
                border: 1px solid var(--line);
                border-radius: 12px;
                background: var(--paper-2);
                color: var(--ink);
                cursor: pointer;
                transition: border-color 0.15s ease, background 0.15s ease;
            }
            .chat-room-page .chat-product:hover { border-color: var(--green); background: var(--green-wash); }
            .chat-room-page .message-bubble.mine .chat-product {
                border-color: rgba(252, 245, 231, 0.24);
                background: rgba(252, 245, 231, 0.13);
                color: #f8f3e6;
            }
            .chat-room-page .message-bubble.mine .chat-product:hover {
                border-color: rgba(252, 245, 231, 0.52);
                background: rgba(252, 245, 231, 0.2);
            }
            .chat-room-page .chat-product__icon {
                display: inline-flex;
                width: 30px;
                height: 30px;
                flex: none;
                align-items: center;
                justify-content: center;
                border-radius: 9px;
                background: var(--gold-soft);
                color: var(--gold-deep);
            }
            .chat-room-page .message-bubble.mine .chat-product__icon {
                background: rgba(252, 245, 231, 0.16);
                color: #f8f3e6;
            }
            .chat-room-page .chat-product__icon svg { width: 15px; height: 15px; }
            .chat-room-page .chat-product__body { flex: 1; min-width: 0; }
            .chat-room-page .chat-product__label {
                display: block;
                font-size: 9px;
                font-weight: 800;
                letter-spacing: 0.1em;
                text-transform: uppercase;
                opacity: 0.64;
            }
            .chat-room-page .chat-product__name {
                display: block;
                overflow: hidden;
                font-size: 12.5px;
                font-weight: 800;
                line-height: 1.35;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            .chat-room-page .chat-product__arrow { flex: none; width: 14px; height: 14px; opacity: 0.7; }

            .chat-room-page .chat-input-footer {
                position: static;
                display: block;
                gap: 0;
                padding: 12px 14px calc(12px + var(--safe-bottom));
                border-top: 1px solid var(--line);
                background: var(--paper);
            }
            .chat-room-page .chat-form {
                display: flex;
                align-items: center;
                gap: 9px;
                width: 100%;
            }
            .chat-room-page .chat-input {
                flex: 1;
                min-width: 0;
                min-height: 46px;
                padding: 11px 18px;
                border-radius: 999px;
                background: var(--paper-2);
            }
            .chat-room-page .chat-input:focus { background: var(--paper); }
            .chat-room-page .chat-send {
                flex: none;
                min-height: 46px;
                padding: 0 19px;
                border-radius: 999px;
            }
            .chat-room-page .chat-send svg { width: 15px; height: 15px; }
            .chat-room-page .chat-form__hint {
                margin: 7px 4px 0;
                color: var(--muted-2);
                font-size: 11.5px;
                font-weight: 600;
            }

            .chat-room-page .chat-empty {
                display: flex;
                flex: 1;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                height: 100%;
                padding: 40px 22px;
                text-align: center;
            }
            .chat-room-page .chat-empty__icon {
                display: flex;
                width: 64px;
                height: 64px;
                align-items: center;
                justify-content: center;
                margin-bottom: 13px;
                border-radius: 50%;
                background: var(--gold-soft);
                color: var(--gold-deep);
            }
            .chat-room-page .chat-empty__icon svg { width: 28px; height: 28px; }
            .chat-room-page .chat-empty h4 {
                margin-bottom: 4px;
                font-family: var(--font-heading);
                font-size: 21px;
                font-weight: 600;
            }
            .chat-room-page .chat-empty p { max-width: 280px; color: var(--muted); font-size: 12.5px; }

            .chat-room-page .chat-aside { align-self: start; }
            .chat-room-page .chat-contact {
                position: sticky;
                top: calc(var(--nav-h) + 18px);
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 7px;
                padding: 26px 20px 20px;
                text-align: center;
            }
            .chat-room-page .chat-contact__avatar {
                display: flex;
                width: 74px;
                height: 74px;
                align-items: center;
                justify-content: center;
                margin-bottom: 4px;
                border-radius: 24px;
                background: var(--green-soft);
                color: var(--green);
                font-family: var(--font-heading);
                font-size: 31px;
                font-weight: 600;
            }
            .chat-room-page .chat-contact__name {
                font-family: var(--font-heading);
                font-size: 23px;
                font-weight: 600;
                letter-spacing: -0.025em;
                line-height: 1.2;
            }
            .chat-room-page .chat-contact__note {
                margin-top: 2px;
                color: var(--muted);
                font-size: 12px;
                line-height: 1.55;
            }
            .chat-room-page .chat-tips {
                width: 100%;
                margin: 2px 0 16px;
                padding: 13px 14px;
                border: 1px solid var(--line);
                border-radius: var(--radius-md);
                background: var(--paper-2);
                text-align: left;
            }
            .chat-room-page .chat-tips__title {
                display: block;
                margin-bottom: 7px;
                color: var(--ink);
                font-size: 11.5px;
                font-weight: 800;
                letter-spacing: 0.1em;
                text-transform: uppercase;
            }
            .chat-room-page .chat-tips li {
                display: flex;
                gap: 7px;
                padding: 3px 0;
                color: var(--muted);
                font-size: 11.5px;
                line-height: 1.45;
            }
            .chat-room-page .chat-tips li::before {
                content: '';
                width: 4px;
                height: 4px;
                flex: none;
                margin-top: 6px;
                border-radius: 50%;
                background: var(--gold);
            }

            @media (max-width: 1080px) {
                .chat-room-page .chat-layout { grid-template-columns: minmax(0, 1fr); max-width: 760px; }
                .chat-room-page .chat-aside { display: none; }
            }

            @media (max-width: 640px) {
                .chat-room-page { padding: 12px 14px 26px; }
                .chat-room-page .chat-shell {
                    height: calc(100dvh - 250px);
                    min-height: 440px;
                    border-radius: var(--radius-lg);
                }
                .chat-room-page .chat-header { padding: 10px 12px; gap: 9px; }
                .chat-room-page .chat-header__avatar { width: 38px; height: 38px; border-radius: 12px; font-size: 17px; }
                .chat-room-page .chat-header__name { font-size: 16px; }
                .chat-room-page .chat-header__status { font-size: 11.5px; }
                .chat-room-page .chat-header__badge { display: none; }
                .chat-room-page .chat-messages { padding: 15px 12px; gap: 11px; }
                .chat-room-page .message-bubble { max-width: 86%; padding: 9px 12px 7px; }
                .chat-room-page .chat-product { min-width: 0; }
                .chat-room-page .chat-input-footer { padding: 10px 11px calc(10px + var(--safe-bottom)); }
                .chat-room-page .chat-form__hint { display: none; }
                .chat-room-page .chat-send { padding: 0 15px; }
            }
        </style>

        <div class="chat-room-page container fade-in">
            <div class="chat-layout">
                <section class="card chat-shell">
                    <!-- Chat Header -->
                    <div class="chat-header">
                        <a href="#/chats" class="btn btn-icon chat-back" title="Kembali ke Kotak Masuk" aria-label="Kembali ke Kotak Masuk">
                            <i data-lucide="arrow-left"></i>
                        </a>
                        <span class="chat-header__avatar" aria-hidden="true">${escapeHtml(initial)}</span>
                        <div class="chat-header__meta">
                            <h1 class="chat-header__name">${escapeHtml(otherName)}</h1>
                            <span class="chat-header__status">
                                <span class="chat-header__dot" aria-hidden="true"></span>
                                ${roleLabel} · Percakapan aman
                            </span>
                        </div>
                        <span class="badge badge-green chat-header__badge">${roleLabel}</span>
                    </div>

                    <!-- Messages Container -->
                    <div id="chat-messages-container" class="chat-messages">
                        <div class="chat-empty">
                            <div class="chat-empty__icon"><i data-lucide="message-circle"></i></div>
                            <p class="text-muted">Menghubungkan obrolan…</p>
                        </div>
                    </div>

                    <!-- Input Footer -->
                    <div class="chat-input-footer">
                        <form id="chat-send-form" class="chat-form">
                            <input type="text" id="chat-message-input" class="form-input chat-input" placeholder="Tulis pesan…" autocomplete="off" aria-label="Tulis pesan" required>
                            <button type="submit" class="btn btn-primary chat-send" aria-label="Kirim pesan">
                                <span>Kirim</span>
                                <i data-lucide="send"></i>
                            </button>
                        </form>
                        <p class="chat-form__hint">Tekan Enter untuk mengirim pesan.</p>
                    </div>
                </section>

                <aside class="chat-aside">
                    <div class="card chat-contact">
                        <div class="chat-contact__avatar" aria-hidden="true">${escapeHtml(initial)}</div>
                        <h2 class="chat-contact__name">${escapeHtml(otherName)}</h2>
                        <span class="badge badge-outline">${roleLabel}</span>
                        <p class="chat-contact__note">Tanyakan stok, varian, atau waktu pengantaran langsung di sini.</p>
                        <div class="divider" style="width: 100%; margin: 14px 0;"></div>
                        <ul class="chat-tips">
                            <li>Sebutkan nama produk dan jumlahnya.</li>
                            <li>Konfirmasi alamat atau ruangan pengantaran.</li>
                            <li>Simpan bukti chat untuk pesanan Anda.</li>
                        </ul>
                        <a href="#/chats" class="btn btn-secondary btn-block">
                            <i data-lucide="inbox"></i> Kotak Masuk
                        </a>
                    </div>
                </aside>
            </div>
        </div>
    `;
}

export async function afterRender(params) {
    if (window.lucide) window.lucide.createIcons();

    const chatId = params.id;
    const user = await Auth.getCurrentUser();
    if (!user) return;

    const messagesContainer = document.getElementById('chat-messages-container');
    const sendForm = document.getElementById('chat-send-form');
    const messageInput = document.getElementById('chat-message-input');

    // Cache nama produk agar kartu mini di dalam chat bisa tampil informatif.
    const productCache = new Map();
    const productPending = new Set();

    const paintProductCard = (card, product) => {
        if (!product) return;
        const nameEl = card.querySelector('.chat-product__name');
        if (nameEl && product.name) nameEl.textContent = product.name;
    };

    const hydrateProductCards = () => {
        if (typeof Store.getProduct !== 'function') return;
        messagesContainer.querySelectorAll('[data-chat-product]').forEach(card => {
            const productId = card.getAttribute('data-chat-product');
            if (!productId) return;

            if (productCache.has(productId)) {
                paintProductCard(card, productCache.get(productId));
                return;
            }
            if (productPending.has(productId)) return;

            productPending.add(productId);
            Store.getProduct(productId).then(product => {
                productCache.set(productId, product);
                messagesContainer.querySelectorAll('[data-chat-product]').forEach(otherCard => {
                    if (otherCard.getAttribute('data-chat-product') === productId) {
                        paintProductCard(otherCard, product);
                    }
                });
            }).catch(() => {
                // Nama produk hanya pelengkap tampilan; pesan tetap tampil.
            }).finally(() => {
                productPending.delete(productId);
            });
        });
    };

    // Subscribe to messages
    const unsubscribe = Store.listenMessages(chatId, (messages) => {
        if (!messages || messages.length === 0) {
            messagesContainer.innerHTML = `
                <div class="chat-empty">
                    <div class="chat-empty__icon"><i data-lucide="message-circle"></i></div>
                    <h4>Belum ada obrolan</h4>
                    <p>Mulai percakapan dengan mengetik pesan di bawah ini.</p>
                </div>
            `;
            if (window.lucide) window.lucide.createIcons();
            return;
        }

        messagesContainer.innerHTML = messages.map(msg => {
            const isMe = msg.senderId === user.id;
            const msgTime = msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
            const cachedProduct = msg.productId ? productCache.get(msg.productId) : null;

            const productCard = msg.productId ? `
                <div class="chat-product"
                     data-chat-product="${escapeHtml(msg.productId)}"
                     onclick="window.location.hash = '/product/${escapeHtml(msg.productId)}'"
                     role="link"
                     tabindex="0"
                     title="Lihat detail produk">
                    <span class="chat-product__icon" aria-hidden="true"><i data-lucide="package"></i></span>
                    <span class="chat-product__body">
                        <span class="chat-product__label">Produk terkait</span>
                        <span class="chat-product__name">${escapeHtml(cachedProduct?.name || 'Lihat detail produk')}</span>
                    </span>
                    <i data-lucide="arrow-up-right" class="chat-product__arrow" aria-hidden="true"></i>
                </div>
            ` : '';

            return `
                <div class="message-row${isMe ? ' is-mine' : ''}">
                    <div class="message-bubble${isMe ? ' mine' : ''}">
                        ${productCard}
                        <p class="message-text">${escapeHtml(msg.text)}</p>
                        <span class="message-time">${msgTime}</span>
                    </div>
                </div>
            `;
        }).join('');

        if (window.lucide) window.lucide.createIcons();
        hydrateProductCards();

        // Auto-scroll to bottom
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    });

    // Handle form submit
    sendForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const text = messageInput.value.trim();
        if (!text) return;

        messageInput.value = '';
        messageInput.focus();

        try {
            await Store.sendMessage(chatId, user.id, text);
        } catch (error) {
            console.error("Gagal mengirim pesan:", error);
            alert("Pesan gagal dikirim, silakan coba lagi.");
        }
    });

    // Cleanup listener on navigation
    // Lepas listener realtime saat pindah halaman, baik lewat hash maupun
    // navigasi internal Router.handleRoute().
    const teardown = () => {
      unsubscribe();
      window.removeEventListener('hashchange', teardown);
      window.removeEventListener('route:before', teardown);
    };
    window.addEventListener('hashchange', teardown);
    window.addEventListener('route:before', teardown);
}
