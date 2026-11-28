import Store from '../store.js?v=24';
import Auth from '../auth.js?v=24';
import Router from '../router.js?v=24';
import { timeAgo, escapeHtml } from '../utils.js?v=24';

export async function render(params) {
    if (!Auth.isLoggedIn()) {
        setTimeout(() => Router.navigate('/login'), 0);
        return `<div class="container text-center mt-5"><p>Mengarahkan ke halaman login...</p></div>`;
    }

    return `
        <style>
            .chats-page { padding: 24px 24px 56px; }
            .chats-page .chats-shell { max-width: 800px; margin: 0 auto; }
            .chats-page .chats-shell .page-header { margin-bottom: 18px; }
            .chats-page .eyebrow svg { width: 14px; height: 14px; }

            .chats-page .chats-card {
                padding: 0;
                overflow: hidden;
                border-radius: var(--radius-xl);
            }

            .chats-page .chats-card__head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 14px;
                padding: 18px 22px;
                border-bottom: 1px solid var(--line);
                background: linear-gradient(135deg, var(--paper-2), var(--paper));
            }

            .chats-page .chats-card__title {
                font-family: var(--font-heading);
                font-size: 21px;
                font-weight: 600;
                letter-spacing: -0.02em;
                line-height: 1.2;
            }

            .chats-page .chats-card__mark {
                display: inline-flex;
                width: 38px;
                height: 38px;
                flex: none;
                align-items: center;
                justify-content: center;
                border-radius: 12px;
                background: var(--green-soft);
                color: var(--green);
            }
            .chats-page .chats-card__mark svg { width: 18px; height: 18px; }

            .chats-page .chat-list {
                display: flex;
                flex-direction: column;
                gap: 9px;
                padding: 14px;
            }

            .chats-page .chat-item {
                position: relative;
                width: 100%;
                align-items: center;
                gap: 14px;
                padding: 14px 15px;
                border-radius: var(--radius-lg);
                cursor: pointer;
                text-align: left;
                transition: border-color 0.15s ease, background 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
            }
            .chats-page .chat-item:hover {
                border-color: var(--line-strong);
                background: var(--paper-2);
                transform: translateY(-1px);
                box-shadow: var(--shadow-sm);
            }
            .chats-page .chat-item:active { transform: translateY(0); }
            .chats-page .chat-item.is-unread {
                border-color: rgba(232, 163, 62, 0.55);
                background: linear-gradient(135deg, var(--paper), var(--gold-soft));
            }
            .chats-page .chat-item.is-unread:hover { border-color: var(--gold); }

            .chats-page .chat-avatar-wrap {
                position: relative;
                display: inline-flex;
                flex: none;
            }

            .chats-page .chat-avatar {
                width: 48px;
                height: 48px;
                border-radius: 16px;
                background: var(--green-soft);
                color: var(--green);
                font-family: var(--font-heading);
                font-size: 20px;
                font-weight: 600;
            }
            .chats-page .chat-item:nth-child(3n + 2) .chat-avatar {
                background: var(--gold-soft);
                color: var(--gold-deep);
            }
            .chats-page .chat-item:nth-child(3n) .chat-avatar {
                background: var(--clay-soft);
                color: var(--clay);
            }
            .chats-page .chat-item.is-unread .chat-avatar {
                background: var(--green);
                color: var(--paper);
            }

            .chats-page .chat-unread-dot {
                position: absolute;
                right: -2px;
                bottom: -2px;
                width: 13px;
                height: 13px;
                border: 2.5px solid var(--paper);
                border-radius: 50%;
                background: var(--gold);
                box-shadow: 0 1px 4px rgba(120, 80, 20, 0.28);
            }

            .chats-page .chat-info { display: flex; flex-direction: column; gap: 5px; }
            .chats-page .chat-info__top,
            .chats-page .chat-info__bottom {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                min-width: 0;
            }
            .chats-page .chat-info__name {
                overflow: hidden;
                color: var(--ink);
                font-size: 14.5px;
                font-weight: 800;
                letter-spacing: -0.01em;
                line-height: 1.3;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            .chats-page .chat-info__time {
                flex: none;
                color: var(--muted-2);
                font-size: 11px;
                font-weight: 700;
                white-space: nowrap;
            }
            .chats-page .chat-info__preview {
                flex: 1;
                min-width: 0;
                overflow: hidden;
                color: var(--muted);
                font-size: 12.5px;
                line-height: 1.45;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            .chats-page .chat-item.is-unread .chat-info__preview {
                color: var(--ink-2);
                font-weight: 700;
            }
            .chats-page .chat-item.is-unread .chat-info__time { color: var(--gold-deep); }

            .chats-page .chats-role {
                flex: none;
                padding: 2px 8px;
                font-size: 11px;
                letter-spacing: 0.04em;
            }

            .chats-page .chats-empty {
                margin: 14px;
                border-style: dashed;
            }
            .chats-page .chats-empty .empty-state-icon svg { width: 30px; height: 30px; color: var(--gold-deep); }

            .chats-page .chat-skeleton { display: flex; flex-direction: column; gap: 9px; padding: 14px; }
            .chats-page .chat-skeleton__row {
                display: flex;
                align-items: center;
                gap: 14px;
                padding: 14px 15px;
                border: 1px solid var(--line);
                border-radius: var(--radius-lg);
                background: var(--paper);
            }
            .chats-page .chat-skeleton__avatar { width: 48px; height: 48px; flex: none; border-radius: 16px; }
            .chats-page .chat-skeleton__body { flex: 1; min-width: 0; }
            .chats-page .chat-skeleton__line { height: 10px; margin: 7px 0; border-radius: 999px; }
            .chats-page .chat-skeleton__line--short { width: 42%; }

            @media (max-width: 640px) {
                .chats-page { padding: 16px 16px 38px; }
                .chats-page .page-header { flex-direction: column; align-items: flex-start; gap: 10px; }
                .chats-page .chats-card__head { padding: 15px 16px; }
                .chats-page .chat-list { padding: 10px; gap: 8px; }
                .chats-page .chat-item { padding: 12px; gap: 11px; }
                .chats-page .chat-avatar { width: 44px; height: 44px; border-radius: 14px; font-size: 18px; }
                .chats-page .chat-info__name { font-size: 14px; }
                .chats-page .chat-info__preview { font-size: 12px; }
                .chats-page .chats-role { display: none; }
                .chats-page .chats-empty { margin: 10px; }
            }
        </style>

        <div class="chats-page container fade-in">
            <div class="chats-shell">
                <div class="page-header">
                    <div class="page-header__main">
                        <span class="eyebrow"><i data-lucide="message-square"></i> Pesan</span>
                        <h1>Kotak Masuk</h1>
                        <p class="page-header__description">Semua percakapan dengan penjual dan pembeli, rapi di satu tempat.</p>
                    </div>
                    <div class="page-header__action">
                        <span id="chats-count" class="badge badge-green">Memuat…</span>
                    </div>
                </div>

                <div class="card chats-card">
                    <div class="chats-card__head">
                        <div>
                            <h2 class="chats-card__title">Percakapan</h2>
                            <p class="text-xs text-muted">Pesan terbaru muncul paling atas.</p>
                        </div>
                        <span class="chats-card__mark" aria-hidden="true"><i data-lucide="message-circle"></i></span>
                    </div>

                    <div id="chats-list-container">
                        <div class="chat-skeleton" aria-hidden="true">
                            ${[0, 1, 2].map(() => `
                                <div class="chat-skeleton__row">
                                    <div class="skeleton chat-skeleton__avatar"></div>
                                    <div class="chat-skeleton__body">
                                        <div class="skeleton chat-skeleton__line" style="width: 38%;"></div>
                                        <div class="skeleton chat-skeleton__line chat-skeleton__line--short"></div>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

export async function afterRender(params) {
    if (window.lucide) window.lucide.createIcons();

    const user = await Auth.getCurrentUser();
    if (!user) return;

    const listContainer = document.getElementById('chats-list-container');
    const countBadge = document.getElementById('chats-count');

    // Subscribe to chat list updates
    const unsubscribe = Store.listenUserChats(user.id, (rooms) => {
        if (!rooms || rooms.length === 0) {
            if (countBadge) {
                countBadge.textContent = '0 percakapan';
                countBadge.className = 'badge badge-outline';
            }
            listContainer.innerHTML = `
                <div class="empty-state chats-empty">
                    <div class="empty-state-icon"><i data-lucide="message-circle"></i></div>
                    <h3>Belum ada obrolan</h3>
                    <p>Hubungi penjual dari detail produk atau pesanan untuk mulai chat.</p>
                    <a href="#/products" class="btn btn-primary mt-4">
                        Lihat Produk <i data-lucide="arrow-right" class="w-4 h-4"></i>
                    </a>
                </div>
            `;
            if (window.lucide) window.lucide.createIcons();
            return;
        }

        if (countBadge) {
            countBadge.textContent = `${rooms.length} percakapan`;
            countBadge.className = 'badge badge-green';
        }

        listContainer.innerHTML = `
            <div class="chat-list">
                ${rooms.map(room => {
                    const isBuyer = room.buyerId === user.id;
                    const otherName = (isBuyer ? room.sellerName : room.buyerName) || 'Pengguna';
                    const roleLabel = isBuyer ? 'Penjual' : 'Pembeli';
                    const hasLastMessage = !!room.lastMessage;
                    const isUnread = hasLastMessage && room.lastMessageSenderId && room.lastMessageSenderId !== user.id;
                    const previewText = hasLastMessage
                        ? `${room.lastMessageSenderId === user.id ? 'Anda: ' : ''}${room.lastMessage}`
                        : 'Belum ada pesan.';
                    const lastActive = room.updatedAt ? timeAgo(room.updatedAt) : '';
                    const initial = otherName.trim().charAt(0).toUpperCase() || '?';

                    return `
                        <div class="chat-item${isUnread ? ' is-unread' : ''}"
                             data-id="${escapeHtml(room.id)}"
                             role="button"
                             tabindex="0"
                             aria-label="Buka percakapan">
                            <span class="chat-avatar-wrap">
                                <span class="chat-avatar">${escapeHtml(initial)}</span>
                                ${isUnread ? '<span class="chat-unread-dot" title="Belum dibaca" aria-label="Belum dibaca"></span>' : ''}
                            </span>

                            <span class="chat-info">
                                <span class="chat-info__top">
                                    <span class="chat-info__name">${escapeHtml(otherName)}</span>
                                    <span class="chat-info__time">${lastActive}</span>
                                </span>
                                <span class="chat-info__bottom">
                                    <span class="chat-info__preview">${escapeHtml(previewText)}</span>
                                    <span class="badge badge-outline chats-role">${roleLabel}</span>
                                </span>
                            </span>
                        </div>
                    `;
                }).join('')}
            </div>
        `;

        if (window.lucide) window.lucide.createIcons();

        // Handle item click
        document.querySelectorAll('.chat-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const id = item.dataset.id;
                Router.navigate(`/chat/${id}`);
            });
        });
    });

    // Cleanup on navigation
    // Lepas listener realtime saat pindah halaman.
    const teardown = () => {
      unsubscribe();
      window.removeEventListener('hashchange', teardown);
      window.removeEventListener('route:before', teardown);
    };
    window.addEventListener('hashchange', teardown);
    window.addEventListener('route:before', teardown);
}
