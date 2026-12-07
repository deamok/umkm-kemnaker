import Store from '../store.js?v=24';
import Auth from '../auth.js?v=24';
import Router from '../router.js?v=24';
import { showToast, timeAgo, escapeHtml, BUILDING_FLOORS, normalizeBuildingName, syncFloorSelect } from '../utils.js?v=26';
import { showModal } from '../components/modal.js?v=24';

const eselonData = {
    "Setjen": [
        "Biro Perencanaan dan Manajemen Kinerja",
        "Biro Keuangan & BMN",
        "Biro OSDM",
        "Biro Hukum",
        "Biro Kerja Sama Luar Negeri dan Humas"
    ],
    "Ditjen Binalavotas": [
        "Sekretariat Direktorat Jenderal",
        "Direktorat Bina Standardisasi Kompetensi dan Program Pelatihan",
        "Direktorat Bina Kelembagaan Pelatihan Vokasi",
        "Direktorat Bina Penyelenggaraan Pelatihan Vokasi dan Pemagangan",
        "Direktorat Bina Peningkatan Produktivitas",
        "Direktorat Bina Instruktur dan Tenaga Pelatihan"
    ],
    "Ditjen Binapenta & PKK": [
        "Sekretariat Direktorat Jenderal",
        "Direktorat Bina Penempatan Tenaga Kerja",
        "Direktorat Bina Penempatan Tenaga Kerja Khusus",
        "Direktorat Bina Perluasan Kesempatan Kerja",
        "Direktorat Pengendalian Penggunaan Tenaga Kerja Asing",
        "Direktorat Bina Pengantar Kerja"
    ],
    "Binwasnaker & K3": [
        "Sekretariat Direktorat Jenderal",
        "Direktorat Bina Sistem Pengawasan Ketenagakerjaan",
        "Direktorat Bina Kelembagaan Keselamatan dan Kesehatan Kerja",
        "Direktorat Bina Pemeriksaaan Norma Ketenagakerjaan",
        "Direktorat Bina Pengujian Keselamatan dan Kesehatan Kerja",
        "Direktorat Bina Pengawas Ketenagakerjaan dan Penguji Keselamatan dan Kesehatan Kerja"
    ],
    "PHI & Jamsos": [
        "Sekretariat Direktorat Jenderal",
        "Direktorat Hubungan Kerja dan Pengupahan",
        "Direktorat Jaminan Sosial Tenaga Kerja dan Fasilitasi Kesejahteraan Pekerja",
        "Direktorat Kelembagaan dan Pencegahan Perselisihan Hubungan Industrial",
        "Direktorat Penyelesaian Perselisihan Hubungan Industrial",
        "Direktorat Bina Mediator Hubungan Industrial"
    ],
    "Itjen": [
        "Sekretariat Inspektorat Jenderal",
        "Inspektorat I",
        "Inspektorat II",
        "Inspektorat III",
        "Inspektorat IV"
    ],
    "Barenbang": [
        "Sekretariat Badan",
        "Pusat Perencanaan Ketenagakerjaan",
        "Pusat Data dan Informasi Ketenagakerjaan",
        "Pusat Penelitian dan Pengembangan Ketenagakerjaan"
    ]
};

const esc = (value) => escapeHtml(value == null ? '' : String(value));
const escAttr = (value) => esc(value).replace(/"/g, '&quot;');

function parseUserAddressParts(user) {
    let gedung = normalizeBuildingName(user.gedung || '');
    let lantai = user.lantai || '';
    let room = user.ruangan || '';

    const raw = (user.address || '').trim();
    if (raw && (!gedung || !lantai || !room)) {
        const parts = raw.split(',').map(s => s.trim()).filter(Boolean);
        const remaining = [];
        for (const part of parts) {
            if (!gedung && /^(Gedung\s+A(\s+Gatsu51)?|Gedung\s+B(\s+Gatsu51)?|Gedung\s+Gatsu\s*44)$/i.test(part)) {
                if (/Gatsu\s*44/i.test(part)) gedung = 'Gedung Gatsu 44';
                else if (/Gedung\s+B/i.test(part)) gedung = 'Gedung B Gatsu51';
                else gedung = 'Gedung A Gatsu51';
            } else if (!lantai && /^Lantai\s+\d+$/i.test(part)) {
                const num = part.match(/\d+/)[0];
                lantai = `Lantai ${num}`;
            } else {
                remaining.push(part);
            }
        }
        if (!room) room = remaining.join(', ');
    }
    return { gedung, lantai, room };
}

const fieldHtml = (label, value, extraClass = '') => `
    <div class="profile-field ${extraClass}">
        <span class="profile-field-label">${label}</span>
        ${value
            ? `<span class="profile-field-value">${value}</span>`
            : `<span class="profile-field-value is-empty">Belum diisi</span>`}
    </div>
`;

export async function render(params) {
    if (!Auth.isLoggedIn()) {
        setTimeout(() => Router.navigate('/login'), 0);
        return `<div class="container text-center mt-5"><p>Mengarahkan ke halaman login...</p></div>`;
    }

    const user = await Auth.getCurrentUser();
    const lapak = await Store.getLapak(user.id);
    const hasLapak = !!lapak;

    const displayName = esc(user.name);
    const displayEmail = esc(user.email);
    const displayPhone = user.phone ? esc(user.phone) : '';
    const displayAddress = user.address ? esc(user.address) : '';
    const displayWarung = user.warungName || lapak?.name || '';
    const joinedLabel = esc(timeAgo(user.createdAt || Date.now()));
    const addrParts = parseUserAddressParts(user);
    const addressFieldsHtml = `
        <div class="form-row">
            <div class="form-group">
                <label class="form-label" for="profile-gedung">Gedung</label>
                <select id="profile-gedung" class="form-select">
                    <option value="">-- Pilih Gedung --</option>
                    ${Object.keys(BUILDING_FLOORS).map(b => `<option value="${b}" ${addrParts.gedung === b ? 'selected' : ''}>${b}</option>`).join('')}
                </select>
            </div>
            <div class="form-group">
                <label class="form-label" for="profile-lantai">Lantai</label>
                <select id="profile-lantai" class="form-select">
                    <option value="">-- Pilih Lantai --</option>
                    ${Array.from({ length: BUILDING_FLOORS[addrParts.gedung] || 8 }, (_, idx) => {
                        const val = `Lantai ${idx + 1}`;
                        return `<option value="${val}" ${addrParts.lantai === val ? 'selected' : ''}>${val}</option>`;
                    }).join('')}
                </select>
            </div>
        </div>
        <div class="form-group">
            <label class="form-label" for="profile-room">Ruangan / unit bagian</label>
            <input type="text" id="profile-room" class="form-input" value="${escAttr(addrParts.room)}" placeholder="Contoh: Ruang Rapat Utama / Bagian PEP">
        </div>
    `;

    const roleLabel = hasLapak ? 'Penjual' : 'Pembeli';
    const roleBadgeClass = hasLapak ? 'badge-green' : 'badge-gold';
    const roleIcon = hasLapak ? 'store' : 'shopping-bag';
    const passwordBtnId = hasLapak ? 'btn-change-password-seller' : 'btn-change-password';

    const avatarHtml = user.avatar && user.avatar.startsWith('data:image')
        ? `<img src="${escAttr(user.avatar)}" alt="Foto profil ${escAttr(user.name)}">`
        : `<span class="profile-avatar-emoji">${esc(user.avatar || '👤')}</span>`;
    const avatarBtnText = user.avatar && user.avatar !== '👤' ? 'Ganti foto' : 'Tambah foto';

    const unitItems = [user.eselon1, user.eselon2, user.bagian].filter(Boolean).map((item) => esc(item));
    const unitHtml = unitItems.length
        ? `<ol class="profile-unit">
                ${unitItems.map((item) => `<li><span class="profile-unit__dot"></span><span>${item}</span></li>`).join('')}
            </ol>`
        : `<span class="profile-field-value is-empty">Belum diisi</span>`;

    const headerHtml = `
        <header class="profile-header profile-hero">
            <div class="profile-avatar-wrap">
                <label for="profile-avatar-file" class="profile-avatar-btn" title="Klik untuk mengganti foto profil" aria-label="Ganti foto profil">
                    <span class="profile-avatar-large">${avatarHtml}</span>
                    <span class="profile-avatar-cam"><i data-lucide="camera"></i></span>
                </label>
                <input type="file" id="profile-avatar-file" accept="image/*" style="display: none;">
                <input type="hidden" id="profile-avatar-base64">
            </div>

            <div class="profile-id">
                <span class="eyebrow">Profil saya</span>
                <h1 class="profile-name">${displayName}</h1>
                <p class="profile-email"><i data-lucide="mail"></i><span>${displayEmail}</span></p>
                <div class="profile-badges">
                    <span class="badge ${roleBadgeClass}"><i data-lucide="${roleIcon}"></i>${roleLabel}</span>
                    <span class="badge badge-outline"><i data-lucide="clock"></i>Bergabung ${joinedLabel}</span>
                </div>
            </div>

            <div class="profile-header-actions">
                <label for="profile-avatar-file" class="btn btn-sm btn-secondary">
                    <i data-lucide="camera"></i><span id="avatar-btn-text">${avatarBtnText}</span>
                </label>
                <button type="button" id="btn-logout" class="btn btn-sm btn-danger">
                    <i data-lucide="log-out"></i> Keluar
                </button>
            </div>
        </header>
    `;

    const viewHtml = `
        <div id="profile-view-container">
            <section class="card profile-card profile-section">
                <div class="profile-card-head">
                    <span class="profile-icon"><i data-lucide="user"></i></span>
                    <div class="profile-card-heading">
                        <h2 class="profile-section-title">Data pribadi</h2>
                        <p class="profile-card-sub">Informasi dasar yang tampil di akun dan pesananmu.</p>
                    </div>
                </div>
                <div class="profile-fields">
                    ${fieldHtml('Nama lengkap', displayName)}
                    ${fieldHtml('Email', displayEmail)}
                    ${fieldHtml('No. handphone', displayPhone, hasLapak ? '' : 'profile-field--full')}
                    ${hasLapak ? fieldHtml('Nama warung', displayWarung ? esc(displayWarung) : '') : ''}
                </div>
            </section>

            <section class="card profile-card profile-section">
                <div class="profile-card-head">
                    <span class="profile-icon"><i data-lucide="map-pin"></i></span>
                    <div class="profile-card-heading">
                        <h2 class="profile-section-title">Alamat &amp; unit kerja</h2>
                        <p class="profile-card-sub">Tujuan pengantaran dan unit tempat kamu bertugas.</p>
                    </div>
                </div>
                <div class="profile-fields">
                    ${fieldHtml('Alamat pengiriman', displayAddress, 'profile-field--full profile-field--address')}
                    <div class="profile-field profile-field--full">
                        <span class="profile-field-label">Unit kerja</span>
                        ${unitHtml}
                    </div>
                </div>
            </section>

            <div class="profile-actions">
                <button type="button" id="btn-edit-profile" class="btn btn-primary">
                    <i data-lucide="pencil"></i> Edit profil
                </button>
            </div>
        </div>
    `;

    const formActions = `
        <div class="profile-form-actions">
            <button type="button" id="btn-cancel-edit" class="btn btn-outline">Batal</button>
            <button type="submit" class="btn btn-primary"><i data-lucide="save"></i> Simpan perubahan</button>
        </div>
    `;

    const editBuyerHtml = `
        <div id="profile-edit-container" style="display: none;">
            <section class="card profile-card">
                <div class="profile-card-head">
                    <span class="profile-icon"><i data-lucide="pencil"></i></span>
                    <div class="profile-card-heading">
                        <h2 class="profile-section-title">Edit profil</h2>
                        <p class="profile-card-sub">Perbarui data diri dan alamat pengantaranmu.</p>
                    </div>
                </div>

                <form id="profile-form-simplified" class="profile-form">
                    <div class="form-row">
                        <div class="form-group">
                            <label class="form-label" for="profile-name">Nama lengkap</label>
                            <input type="text" id="profile-name" class="form-input" value="${escAttr(user.name)}" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="profile-email-readonly">Email</label>
                            <input type="email" id="profile-email-readonly" class="form-input profile-readonly" value="${escAttr(user.email)}" readonly>
                        </div>
                    </div>

                    <div class="form-group">
                        <label class="form-label" for="profile-phone">No. handphone</label>
                        <input type="tel" id="profile-phone" class="form-input" value="${escAttr(user.phone || '')}" placeholder="08xxxxxxxxxx">
                    </div>

                    ${addressFieldsHtml}

                    ${formActions}
                </form>
            </section>
        </div>
    `;

    const editSellerHtml = `
        <div id="profile-edit-container" style="display: none;">
            <section class="card profile-card">
                <div class="profile-card-head">
                    <span class="profile-icon"><i data-lucide="pencil"></i></span>
                    <div class="profile-card-heading">
                        <h2 class="profile-section-title">Edit profil</h2>
                        <p class="profile-card-sub">Perbarui data diri, warung, dan unit kerjamu.</p>
                    </div>
                </div>

                <form id="profile-form-full" class="profile-form">
                    <div class="form-row">
                        <div class="form-group">
                            <label class="form-label" for="profile-name">Nama lengkap</label>
                            <input type="text" id="profile-name" class="form-input" value="${escAttr(user.name)}" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="profile-email-readonly">Email</label>
                            <input type="email" id="profile-email-readonly" class="form-input profile-readonly" value="${escAttr(user.email)}" readonly>
                        </div>
                    </div>

                    <div class="form-group">
                        <label class="form-label" for="profile-phone">No. handphone</label>
                        <input type="tel" id="profile-phone" class="form-input" value="${escAttr(user.phone || '')}" placeholder="08xxxxxxxxxx">
                    </div>

                    <div class="form-group">
                        <label class="form-label" for="profile-warung">Nama warung / lapak</label>
                        <input type="text" id="profile-warung" class="form-input" value="${escAttr(user.warungName || lapak?.name || '')}" placeholder="Contoh: Kopi Kekinian Bu Sari">
                    </div>

                    ${addressFieldsHtml}

                    <div class="form-row">
                        <div class="form-group">
                            <label class="form-label" for="profile-eselon1">Unit Eselon I</label>
                            <select id="profile-eselon1" class="form-select">
                                <option value="">-- Pilih Unit Eselon I --</option>
                                <option value="Setjen" ${user.eselon1 === 'Setjen' ? 'selected' : ''}>Setjen</option>
                                <option value="Ditjen Binalavotas" ${user.eselon1 === 'Ditjen Binalavotas' ? 'selected' : ''}>Ditjen Binalavotas</option>
                                <option value="Ditjen Binapenta & PKK" ${user.eselon1 === 'Ditjen Binapenta & PKK' ? 'selected' : ''}>Ditjen Binapenta & PKK</option>
                                <option value="Binwasnaker & K3" ${user.eselon1 === 'Binwasnaker & K3' ? 'selected' : ''}>Binwasnaker & K3</option>
                                <option value="PHI & Jamsos" ${user.eselon1 === 'PHI & Jamsos' ? 'selected' : ''}>PHI & Jamsos</option>
                                <option value="Itjen" ${user.eselon1 === 'Itjen' ? 'selected' : ''}>Itjen</option>
                                <option value="Barenbang" ${user.eselon1 === 'Barenbang' ? 'selected' : ''}>Barenbang</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="profile-eselon2">Unit Eselon II</label>
                            <select id="profile-eselon2" class="form-select">
                                <option value="">-- Pilih Eselon I Terlebih Dahulu --</option>
                            </select>
                            <input type="hidden" id="saved-eselon2" value="${escAttr(user.eselon2 || '')}">
                        </div>
                    </div>

                    <div class="form-group">
                        <label class="form-label" for="profile-bagian">Bagian / Divisi</label>
                        <input type="text" id="profile-bagian" class="form-input" value="${escAttr(user.bagian || '')}" placeholder="Contoh: Bagian Umum">
                    </div>

                    ${formActions}
                </form>
            </section>
        </div>
    `;

    const securityCard = `
        <section class="card profile-card profile-section">
            <div class="profile-card-head">
                <span class="profile-icon"><i data-lucide="key"></i></span>
                <div class="profile-card-heading">
                    <h2 class="profile-section-title">Keamanan</h2>
                    <p class="profile-card-sub">Jaga akunmu tetap aman.</p>
                </div>
            </div>
            <p class="profile-security-note">Ganti kata sandi secara berkala. Minimal 6 karakter dan jangan bagikan ke siapa pun.</p>
            <button type="button" id="${passwordBtnId}" class="btn btn-soft btn-block">
                <i data-lucide="key"></i> Ubah kata sandi
            </button>
        </section>
    `;

    const shopCard = hasLapak
        ? `
        <section class="card profile-card profile-section">
            <div class="profile-card-head">
                <span class="profile-icon profile-icon--gold"><i data-lucide="store"></i></span>
                <div class="profile-card-heading">
                    <h2 class="profile-section-title">Lapak saya</h2>
                    <p class="profile-card-sub">Warung yang kamu kelola.</p>
                </div>
            </div>
            <div class="profile-shop">
                <span class="profile-shop__mark"><i data-lucide="store"></i></span>
                <div class="profile-shop__info">
                    <strong>${esc(lapak.name)}</strong>
                    <p>${lapak.description ? esc(lapak.description) : 'Belum ada deskripsi warung.'}</p>
                </div>
            </div>
            <a href="#/dashboard" class="btn btn-gold btn-block">
                <i data-lucide="layout-dashboard"></i> Kelola lapak
            </a>
        </section>
        `
        : `
        <section class="card profile-card profile-section">
            <div class="profile-card-head">
                <span class="profile-icon profile-icon--gold"><i data-lucide="store"></i></span>
                <div class="profile-card-heading">
                    <h2 class="profile-section-title">Lapak saya</h2>
                    <p class="profile-card-sub">Mulai jualan ke rekan kantor.</p>
                </div>
            </div>
            <div class="profile-shop-empty">
                <span class="profile-shop-empty__icon"><i data-lucide="store"></i></span>
                <strong>Belum punya lapak</strong>
                <p>Buka warung dan tawarkan masakan atau karya terbaikmu.</p>
            </div>
            <a href="#/dashboard" class="btn btn-gold btn-block">
                <i data-lucide="plus"></i> Buka lapak sekarang
            </a>
        </section>
        `;

    return `
        <style>
            .profile-shell {
                max-width: 1120px;
                padding: 26px 22px 60px;
            }

            .profile-header.profile-hero {
                position: relative;
                overflow: hidden;
                gap: 22px;
                padding: 26px 28px;
                margin-bottom: 20px;
                background:
                    radial-gradient(circle at 94% 0, rgba(232, 163, 62, 0.18), transparent 15rem),
                    radial-gradient(circle at 0 100%, rgba(31, 90, 66, 0.08), transparent 16rem),
                    linear-gradient(135deg, var(--paper), var(--paper-2));
            }

            .profile-hero::after {
                content: '';
                position: absolute;
                right: 0;
                bottom: 0;
                left: 0;
                height: 3px;
                background: linear-gradient(90deg, var(--green), var(--green-2) 55%, var(--gold));
            }

            .profile-avatar-wrap {
                flex: none;
            }

            .profile-avatar-btn {
                position: relative;
                display: block;
                flex: none;
                border-radius: 50%;
            }

            .profile-avatar-btn .profile-avatar-large {
                width: 108px;
                height: 108px;
                border: 4px solid var(--paper);
                font-size: 42px;
                box-shadow: 0 0 0 1px var(--line), var(--shadow-md);
                transition: transform var(--transition-normal), box-shadow var(--transition-normal);
            }

            .profile-avatar-btn:hover .profile-avatar-large {
                transform: translateY(-2px);
                box-shadow: 0 0 0 1px var(--line), var(--shadow-lg);
            }

            .profile-avatar-emoji {
                line-height: 1;
            }

            .profile-avatar-cam {
                position: absolute;
                right: 1px;
                bottom: 3px;
                display: flex;
                width: 33px;
                height: 33px;
                align-items: center;
                justify-content: center;
                border: 3px solid var(--paper);
                border-radius: 50%;
                background: var(--green);
                color: #fcf5e7;
                box-shadow: var(--shadow-sm);
                transition: background var(--transition-fast), color var(--transition-fast);
            }

            .profile-avatar-cam svg {
                width: 14px;
                height: 14px;
            }

            .profile-avatar-btn:hover .profile-avatar-cam {
                background: var(--gold);
                color: #26351f;
            }

            .profile-id {
                display: flex;
                flex: 1;
                min-width: 0;
                flex-direction: column;
                gap: 4px;
            }

            .profile-name {
                margin: 0;
                font-size: clamp(26px, 2.4vw, 32px);
                overflow-wrap: anywhere;
            }

            .profile-email {
                display: flex;
                align-items: center;
                gap: 7px;
                color: var(--muted);
                font-size: 13.5px;
                font-weight: 600;
                overflow-wrap: anywhere;
            }

            .profile-email svg {
                width: 15px;
                height: 15px;
                flex: none;
                color: var(--muted-2);
            }

            .profile-badges {
                display: flex;
                flex-wrap: wrap;
                gap: 7px;
                margin-top: 5px;
            }

            .profile-badges .badge {
                padding: 5px 11px;
            }

            .profile-badges .badge svg {
                width: 12px;
                height: 12px;
            }

            .profile-header-actions {
                display: flex;
                flex-direction: column;
                gap: 8px;
                margin-left: auto;
                align-self: center;
            }

            .profile-header-actions .btn {
                min-width: 132px;
                justify-content: flex-start;
            }

            .profile-layout {
                display: grid;
                grid-template-columns: minmax(0, 1.65fr) minmax(280px, 0.85fr);
                gap: 20px;
                align-items: start;
            }

            .profile-main,
            .profile-side {
                display: flex;
                min-width: 0;
                flex-direction: column;
                gap: 18px;
            }

            .profile-card {
                padding: 22px 24px;
                border-radius: var(--radius-xl);
                box-shadow: var(--shadow-sm);
            }

            .profile-card.profile-section {
                margin-bottom: 0;
            }

            .profile-card-head {
                display: flex;
                align-items: flex-start;
                gap: 12px;
                margin-bottom: 16px;
            }

            .profile-icon {
                display: flex;
                width: 42px;
                height: 42px;
                flex: none;
                align-items: center;
                justify-content: center;
                border-radius: 13px;
                background: var(--green-soft);
                color: var(--green);
            }

            .profile-icon svg {
                width: 19px;
                height: 19px;
            }

            .profile-icon--gold {
                background: var(--gold-soft);
                color: var(--gold-deep);
            }

            .profile-card-heading {
                min-width: 0;
            }

            .profile-section-title {
                margin: 0;
                font-size: 21px;
            }

            .profile-card-sub {
                margin-top: 2px;
                color: var(--muted);
                font-size: 12.5px;
                line-height: 1.5;
            }

            .profile-fields {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 12px;
            }

            .profile-field {
                display: flex;
                min-width: 0;
                flex-direction: column;
                gap: 4px;
                padding: 12px 14px;
                border: 1px solid var(--line);
                border-radius: 14px;
                background: var(--paper-2);
            }

            .profile-field--full {
                grid-column: 1 / -1;
            }

            .profile-field-label {
                color: var(--muted);
                font-size: 11.5px;
                font-weight: 800;
                letter-spacing: 0.09em;
                text-transform: uppercase;
            }

            .profile-field-value {
                color: var(--ink);
                font-size: 14px;
                font-weight: 700;
                line-height: 1.5;
                overflow-wrap: anywhere;
            }

            .profile-field-value.is-empty {
                color: var(--muted-2);
                font-style: italic;
                font-weight: 600;
            }

            .profile-field--address .profile-field-value {
                font-weight: 600;
                line-height: 1.6;
                white-space: pre-wrap;
            }

            .profile-unit {
                display: flex;
                flex-direction: column;
                margin-top: 2px;
            }

            .profile-unit li {
                position: relative;
                display: flex;
                align-items: flex-start;
                gap: 11px;
                padding-bottom: 12px;
                color: var(--ink-2);
                font-size: 13.5px;
                font-weight: 700;
                line-height: 1.5;
            }

            .profile-unit li:last-child {
                padding-bottom: 0;
            }

            .profile-unit li:not(:last-child)::before {
                content: '';
                position: absolute;
                top: 14px;
                bottom: 0;
                left: 4px;
                width: 1px;
                background: var(--line-strong);
            }

            .profile-unit__dot {
                width: 9px;
                height: 9px;
                flex: none;
                margin-top: 6px;
                border-radius: 50%;
                background: var(--gold);
                box-shadow: 0 0 0 4px var(--gold-soft);
            }

            .profile-actions {
                display: flex;
                justify-content: flex-end;
            }

            .profile-actions .btn {
                min-height: 46px;
                padding: 0 22px;
            }

            .profile-security-note {
                margin: 0 0 14px;
                color: var(--muted);
                font-size: 13px;
                line-height: 1.6;
            }

            .profile-side .btn-block {
                min-height: 46px;
            }

            .profile-shop {
                display: flex;
                align-items: flex-start;
                gap: 12px;
                padding: 14px;
                margin-bottom: 14px;
                border: 1px solid var(--line);
                border-radius: 16px;
                background: var(--paper-2);
            }

            .profile-shop__mark {
                display: flex;
                width: 42px;
                height: 42px;
                flex: none;
                align-items: center;
                justify-content: center;
                border-radius: 12px;
                background: var(--gold-soft);
                color: var(--gold-deep);
            }

            .profile-shop__mark svg {
                width: 20px;
                height: 20px;
            }

            .profile-shop__info {
                min-width: 0;
            }

            .profile-shop__info strong {
                display: block;
                color: var(--ink);
                font-family: var(--font-heading);
                font-size: 18px;
                font-weight: 600;
                letter-spacing: -0.01em;
                line-height: 1.3;
            }

            .profile-shop__info p {
                display: -webkit-box;
                margin-top: 3px;
                overflow: hidden;
                color: var(--muted);
                font-size: 12.5px;
                line-height: 1.55;
                -webkit-box-orient: vertical;
                -webkit-line-clamp: 2;
            }

            .profile-shop-empty {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 4px;
                padding: 20px 14px;
                margin-bottom: 14px;
                border: 1px dashed var(--line-strong);
                border-radius: 16px;
                background: var(--paper-2);
                text-align: center;
            }

            .profile-shop-empty__icon {
                display: flex;
                width: 46px;
                height: 46px;
                align-items: center;
                justify-content: center;
                margin-bottom: 4px;
                border-radius: 50%;
                background: var(--gold-soft);
                color: var(--gold-deep);
            }

            .profile-shop-empty__icon svg {
                width: 22px;
                height: 22px;
            }

            .profile-shop-empty strong {
                color: var(--ink);
                font-size: 14px;
                font-weight: 800;
            }

            .profile-shop-empty p {
                max-width: 220px;
                color: var(--muted);
                font-size: 12px;
                line-height: 1.55;
            }

            .profile-form {
                display: flex;
                flex-direction: column;
            }

            .profile-form .form-row {
                gap: 14px;
            }

            .profile-form .form-group {
                margin-bottom: 14px;
            }

            .profile-readonly {
                background: var(--bg-deep);
                color: var(--muted);
                cursor: not-allowed;
            }

            .profile-form-actions {
                display: flex;
                justify-content: flex-end;
                gap: 10px;
                margin-top: 6px;
                padding-top: 18px;
                border-top: 1px solid var(--line);
            }

            .profile-form-actions .btn {
                min-height: 46px;
                padding: 0 20px;
            }

            @media (max-width: 1000px) {
                .profile-layout {
                    grid-template-columns: minmax(0, 1fr);
                }
            }

            @media (max-width: 760px) {
                .profile-shell {
                    padding: 20px 16px 48px;
                }

                .profile-header.profile-hero {
                    flex-direction: column;
                    align-items: flex-start;
                    gap: 16px;
                    padding: 22px 20px;
                }

                .profile-header-actions {
                    flex-direction: row;
                    width: 100%;
                    margin-left: 0;
                }

                .profile-header-actions .btn {
                    flex: 1;
                    min-height: 42px;
                    justify-content: center;
                    min-width: 0;
                }
            }

            @media (max-width: 640px) {
                .profile-card {
                    padding: 18px;
                }

                .profile-avatar-btn .profile-avatar-large {
                    width: 94px;
                    height: 94px;
                    font-size: 36px;
                }

                .profile-fields {
                    grid-template-columns: minmax(0, 1fr);
                }

                .profile-actions .btn {
                    width: 100%;
                }

                .profile-form-actions {
                    flex-direction: column-reverse;
                }

                .profile-form-actions .btn {
                    width: 100%;
                }
            }
        </style>
        <div class="profile-page container profile-shell fade-in">
            ${headerHtml}

            <div class="profile-layout">
                <div class="profile-main">
                    ${viewHtml}
                    ${hasLapak ? editSellerHtml : editBuyerHtml}
                </div>

                <aside class="profile-side">
                    ${securityCard}
                    ${shopCard}
                </aside>
            </div>
        </div>
    `;
}

export async function afterRender(params) {
    if (window.lucide) window.lucide.createIcons();
    
    const user = await Auth.getCurrentUser();
    const fileInput = document.getElementById('profile-avatar-file');
    const base64Input = document.getElementById('profile-avatar-base64');
    
    fileInput?.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = async (e) => {
                const base64Data = e.target.result;
                base64Input.value = base64Data;
                
                showToast('Memperbarui foto profil...', 'info');
                
                // Get all profile details
                const currentUser = await Auth.getCurrentUser();
                const updates = {
                    name: currentUser.name,
                    phone: currentUser.phone || '',
                    avatar: base64Data,
                    warungName: currentUser.warungName || '',
                    address: currentUser.address || '',
                    eselon1: currentUser.eselon1 || '',
                    eselon2: currentUser.eselon2 || '',
                    bagian: currentUser.bagian || ''
                };
                
                await Auth.updateProfile(updates);
                showToast('Foto profil berhasil diperbarui!', 'success');
                await Router.handleRoute();
            };
            reader.readAsDataURL(file);
        }
    });

    // Toggle view / edit mode for non-lapak users
    const btnEditProfile = document.getElementById('btn-edit-profile');
    const btnCancelEdit = document.getElementById('btn-cancel-edit');
    const viewContainer = document.getElementById('profile-view-container');
    const editContainer = document.getElementById('profile-edit-container');

    if (btnEditProfile && btnCancelEdit && viewContainer && editContainer) {
        btnEditProfile.addEventListener('click', () => {
            viewContainer.style.display = 'none';
            editContainer.style.display = 'block';
        });

        btnCancelEdit.addEventListener('click', () => {
            editContainer.style.display = 'none';
            viewContainer.style.display = 'block';
        });
    }
    
    // Change password logic
    const handlePasswordChange = () => {
        showModal({
            title: 'Ubah Kata Sandi',
            content: `
                <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                    <div class="form-group" style="margin: 0;">
                        <label class="form-label font-bold text-sm block" style="margin-bottom: 4px; color: var(--accent-primary);">Kata Sandi Lama</label>
                        <input type="password" id="old-password" class="form-input" style="width: 100%; border: 1px solid var(--border-glass); padding: 0.75rem 1rem; border-radius: var(--radius-md);" placeholder="Masukkan kata sandi lama" required>
                    </div>
                    <div class="form-group" style="margin: 0;">
                        <label class="form-label font-bold text-sm block" style="margin-bottom: 4px; color: var(--accent-primary);">Kata Sandi Baru</label>
                        <input type="password" id="new-password" class="form-input" style="width: 100%; border: 1px solid var(--border-glass); padding: 0.75rem 1rem; border-radius: var(--radius-md);" placeholder="Masukkan kata sandi baru" required>
                    </div>
                </div>
            `,
            confirmText: 'Simpan Sandi Baru',
            cancelText: 'Batal',
            onConfirm: async () => {
                const oldPw = document.getElementById('old-password')?.value;
                const newPw = document.getElementById('new-password')?.value;
                
                if (!oldPw || !newPw) {
                    showToast('Semua kolom sandi wajib diisi', 'error');
                    return;
                }
                
                if (newPw.length < 6) {
                    showToast('Kata sandi baru minimal 6 karakter', 'error');
                    return;
                }

                if (oldPw !== user.password) {
                    showToast('Kata sandi lama tidak sesuai', 'error');
                    return;
                }

                await Auth.updateProfile({ password: newPw });
                showToast('Kata sandi berhasil diperbarui!', 'success');
            }
        });
    };

    const btnChangePw = document.getElementById('btn-change-password');
    const btnChangePwSeller = document.getElementById('btn-change-password-seller');
    if (btnChangePw) btnChangePw.addEventListener('click', handlePasswordChange);
    if (btnChangePwSeller) btnChangePwSeller.addEventListener('click', handlePasswordChange);

    const eselon1Select = document.getElementById('profile-eselon1');
    const eselon2Select = document.getElementById('profile-eselon2');
    const savedEselon2 = document.getElementById('saved-eselon2')?.value;

    if (eselon1Select && eselon2Select) {
        eselon1Select.addEventListener('change', () => {
            const selected1 = eselon1Select.value;
            eselon2Select.innerHTML = '<option value="">-- Pilih Unit Eselon II --</option>';
            
            if (selected1 && eselonData[selected1]) {
                eselonData[selected1].forEach(opt => {
                    const optionEl = document.createElement('option');
                    optionEl.value = opt;
                    optionEl.textContent = opt;
                    if (opt === savedEselon2) {
                        optionEl.selected = true;
                    }
                    eselon2Select.appendChild(optionEl);
                });
            } else {
                eselon2Select.innerHTML = '<option value="">-- Pilih Eselon I Terlebih Dahulu --</option>';
            }
        });
        
        // Trigger on load
        eselon1Select.dispatchEvent(new Event('change'));
    }

    const profileGedungSelect = document.getElementById('profile-gedung');
    const profileLantaiSelect = document.getElementById('profile-lantai');
    if (profileGedungSelect && profileLantaiSelect) {
        profileGedungSelect.addEventListener('change', () => {
            syncFloorSelect(profileGedungSelect, profileLantaiSelect, {
                valuePrefix: 'Lantai ',
                placeholder: '-- Pilih Lantai --'
            });
        });
    }

    const handleFormSubmit = async (e, formId) => {
        e.preventDefault();
        
        let newAvatar = base64Input?.value;
        if (!newAvatar && user.avatar) {
            newAvatar = user.avatar; // Keep old avatar if no new file is uploaded
        }

        const gedung = document.getElementById('profile-gedung')?.value || '';
        const lantai = document.getElementById('profile-lantai')?.value || '';
        const room = document.getElementById('profile-room')?.value.trim() || '';
        const composedAddress = [room, gedung, lantai].filter(Boolean).join(', ');

        let updates = {};
        if (formId === 'profile-form-simplified') {
            updates = {
                name: document.getElementById('profile-name').value.trim(),
                phone: document.getElementById('profile-phone').value.trim(),
                avatar: newAvatar || '👤',
                address: composedAddress,
                gedung,
                lantai,
                ruangan: room,
                warungName: user.warungName || '',
                eselon1: user.eselon1 || '',
                eselon2: user.eselon2 || '',
                bagian: user.bagian || ''
            };
        } else {
            updates = {
                name: document.getElementById('profile-name').value.trim(),
                phone: document.getElementById('profile-phone').value.trim(),
                avatar: newAvatar || '👤',
                warungName: document.getElementById('profile-warung').value.trim(),
                address: composedAddress,
                gedung,
                lantai,
                ruangan: room,
                eselon1: document.getElementById('profile-eselon1').value,
                eselon2: document.getElementById('profile-eselon2').value.trim(),
                bagian: document.getElementById('profile-bagian').value.trim()
            };
        }

        if (!updates.name) {
            showToast('Nama tidak boleh kosong', 'error');
            return;
        }

        await Auth.updateProfile(updates);

        if (formId === 'profile-form-full') {
            await Store.updateLapak(user.id, {
                name: updates.warungName,
                description: `Warung milik ${updates.name}`
            });
        }

        showToast('Profil berhasil diperbarui!', 'success');
        await Router.handleRoute();
    };

    document.getElementById('profile-form-simplified')?.addEventListener('submit', (e) => handleFormSubmit(e, 'profile-form-simplified'));
    document.getElementById('profile-form-full')?.addEventListener('submit', (e) => handleFormSubmit(e, 'profile-form-full'));

    document.getElementById('btn-logout')?.addEventListener('click', () => {
        if(confirm('Apakah Anda yakin ingin keluar?')) {
            Auth.logout();
            showToast('Anda telah keluar', 'success');
            Router.navigate('/');
        }
    });
}
