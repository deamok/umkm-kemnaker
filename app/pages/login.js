import Auth from '../auth.js?v=24';
import Store from '../store.js?v=24';
import Router from '../router.js?v=24';
import { showToast } from '../utils.js?v=24';
import { showModal } from '../components/modal.js?v=24';

export function render() {
    return `
        <style>
            .login-page {
                position: relative;
            }

            .auth-shell {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 16px;
                width: 100%;
                max-width: 460px;
            }

            .auth-card.login-card {
                position: relative;
                max-width: 436px;
                padding: 34px 32px 28px;
                border-radius: 28px;
                background:
                    radial-gradient(circle at 100% 0, rgba(232, 163, 62, 0.09), transparent 13rem),
                    var(--paper);
                box-shadow: var(--shadow-md);
                overflow: hidden;
            }

            .login-card::before {
                content: '';
                position: absolute;
                top: 0;
                right: 0;
                left: 0;
                height: 4px;
                background: linear-gradient(90deg, var(--green), var(--green-2) 55%, var(--gold));
            }

            .auth-brand {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 11px;
                margin-bottom: 22px;
            }

            .auth-brand__logo {
                display: flex;
                width: 46px;
                height: 46px;
                flex: none;
                align-items: center;
                justify-content: center;
                border: 1px solid var(--line);
                border-radius: 14px;
                background: var(--paper);
                box-shadow: var(--shadow-sm);
                overflow: hidden;
            }

            .auth-brand__logo img {
                width: 100%;
                height: 100%;
                object-fit: contain;
                padding: 3px;
            }

            .auth-brand__text {
                display: flex;
                flex-direction: column;
                line-height: 1.1;
            }

            .auth-brand__text strong {
                font-family: var(--font-heading);
                font-size: 20px;
                font-weight: 600;
                letter-spacing: -0.02em;
                color: var(--ink);
            }

            .auth-brand__text small {
                color: var(--muted);
                font-size: 11px;
                font-weight: 800;
                letter-spacing: 0.16em;
                text-transform: uppercase;
            }

            .auth-heading {
                margin-bottom: 22px;
                text-align: center;
            }

            .auth-heading .auth-title {
                margin: 6px 0 6px;
                color: var(--ink);
            }

            .auth-heading .auth-title em {
                color: var(--green);
                font-style: italic;
                font-weight: 600;
            }

            .auth-subtitle {
                max-width: 300px;
                margin: 0 auto;
                color: var(--muted);
                font-size: 13.5px;
                line-height: 1.6;
            }

            .auth-form {
                display: flex;
                flex-direction: column;
                gap: 15px;
            }

            .auth-form .form-group {
                margin-bottom: 0;
            }

            .auth-label-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
            }

            .auth-field {
                position: relative;
            }

            .auth-field__icon {
                position: absolute;
                top: 50%;
                left: 14px;
                width: 17px;
                height: 17px;
                transform: translateY(-50%);
                color: var(--muted);
                pointer-events: none;
                transition: color var(--transition-fast);
            }

            .auth-field .form-input {
                min-height: 48px;
                padding-left: 42px;
            }

            .auth-field:focus-within .auth-field__icon {
                color: var(--green);
            }

            .auth-link {
                color: var(--green);
                font-size: 12.5px;
                font-weight: 700;
                line-height: 1;
                transition: color var(--transition-fast);
            }

            .auth-link:hover {
                color: var(--green-2);
                text-decoration: underline;
            }

            #login-error {
                margin-bottom: 15px;
            }

            .auth-submit {
                min-height: 50px;
                margin-top: 4px;
                font-size: 15px;
            }

            .auth-footer {
                margin-top: 20px;
                padding-top: 18px;
                border-top: 1px solid var(--line);
            }

            .auth-footer p {
                color: var(--muted);
                font-size: 13px;
            }

            .auth-footer__link {
                color: var(--green);
                font-weight: 800;
                text-decoration: underline;
                text-decoration-color: rgba(31, 90, 66, 0.28);
                text-underline-offset: 3px;
                transition: color var(--transition-fast), text-decoration-color var(--transition-fast);
            }

            .auth-footer__link:hover {
                color: var(--green-2);
                text-decoration-color: currentColor;
            }

            .auth-note {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 7px;
                color: var(--muted);
                font-size: 11.5px;
                font-weight: 600;
                text-align: center;
            }

            .auth-note svg {
                width: 14px;
                height: 14px;
                color: var(--gold-deep);
            }

            @media (max-width: 640px) {
                .auth-card.login-card {
                    padding: 26px 22px 22px;
                    border-radius: 24px;
                }

                .auth-brand {
                    margin-bottom: 18px;
                }

                .auth-heading {
                    margin-bottom: 18px;
                }

                .auth-heading .auth-title {
                    font-size: 27px;
                }
            }
        </style>
        <div class="auth-page login-page fade-in">
            <div class="auth-shell">
                <div class="auth-card login-card">
                    <div class="auth-brand">
                        <img src="img/umkm-wordmark.png" alt="UMKM Kemnaker" class="auth-wordmark">
                    </div>

                    <div class="auth-heading">
                        <span class="eyebrow">Selamat datang kembali</span>
                        <h1 class="auth-title">Masuk ke <em>akun Anda</em></h1>
                        <p class="auth-subtitle">Jajan dari rekan kantor, diantar sampai meja kerja.</p>
                    </div>

                    <div id="login-error" class="form-error hidden" role="alert"></div>

                    <form id="login-form" class="auth-form">
                        <div class="form-group">
                            <label for="email" class="form-label">Email</label>
                            <div class="auth-field">
                                <i data-lucide="mail" class="auth-field__icon"></i>
                                <input type="email" id="email" required class="form-input" placeholder="nama@kemnaker.go.id" autocomplete="email">
                            </div>
                        </div>

                        <div class="form-group">
                            <div class="auth-label-row">
                                <label for="password" class="form-label">Password</label>
                                <a href="javascript:void(0)" id="btn-forgot-password" class="auth-link">Lupa password?</a>
                            </div>
                            <div class="auth-field">
                                <i data-lucide="lock" class="auth-field__icon"></i>
                                <input type="password" id="password" required class="form-input" placeholder="••••••••" autocomplete="current-password">
                            </div>
                        </div>

                        <button type="submit" class="btn btn-primary btn-block auth-submit">
                            Masuk
                            <i data-lucide="arrow-right" style="width:17px;height:17px;"></i>
                        </button>
                    </form>

                    <div class="auth-footer">
                        <p>Belum punya akun? <a href="#/register" class="auth-footer__link">Daftar di sini</a></p>
                    </div>
                </div>

                <p class="auth-note">
                    <i data-lucide="shield-check"></i>
                    Khusus pegawai Kemnaker &middot; gratis ongkir kantor
                </p>
            </div>
        </div>
    `;
}

export function afterRender(params) {
    // Check if it's a reset password link first
    const hash = window.location.hash;
    const isResetLink = hash.includes('?reset=') || (params && params.reset);

    if (Auth.isLoggedIn() && !isResetLink) {
        Router.navigate('/');
        return;
    }

    const form = document.getElementById('login-form');
    const errorDiv = document.getElementById('login-error');
    const forgotBtn = document.getElementById('btn-forgot-password');

    // Handle Reset Password Link
    if (hash.includes('?reset=')) {
        (async () => {
            const queryParams = new URLSearchParams(hash.split('?')[1]);
            const userId = queryParams.get('reset');
            const token = queryParams.get('token');
            
            if (userId && token) {
                const user = await Store.getUser(userId);
                
                if (user && user.resetToken === token) {
                    setTimeout(() => {
                        showModal({
                            title: 'Atur Ulang Kata Sandi',
                            content: `
                                <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                                    <p style="margin: 0; font-size: 0.9rem; color: var(--text-secondary); line-height: 1.4;">Silakan masukkan kata sandi baru Anda.</p>
                                    <div class="form-group" style="margin: 0;">
                                        <label class="form-label font-bold text-sm block" style="margin-bottom: 4px; color: var(--accent-primary);">Kata Sandi Baru</label>
                                        <input type="password" id="reset-new-password" class="form-input" style="width: 100%; border: 1px solid var(--border-glass); padding: 0.75rem 1rem; border-radius: var(--radius-md);" placeholder="Minimal 6 karakter" required>
                                    </div>
                                    <div class="form-group" style="margin: 0;">
                                        <label class="form-label font-bold text-sm block" style="margin-bottom: 4px; color: var(--accent-primary);">Konfirmasi Sandi Baru</label>
                                        <input type="password" id="reset-confirm-password" class="form-input" style="width: 100%; border: 1px solid var(--border-glass); padding: 0.75rem 1rem; border-radius: var(--radius-md);" placeholder="Ketik ulang sandi baru" required>
                                    </div>
                                </div>
                            `,
                            confirmText: 'Simpan Sandi Baru',
                            cancelText: 'Batal',
                            onConfirm: async () => {
                                const newPw = document.getElementById('reset-new-password')?.value;
                                const confirmPw = document.getElementById('reset-confirm-password')?.value;
                                
                                if (!newPw || newPw.length < 6) {
                                    showToast('Kata sandi baru minimal 6 karakter', 'error');
                                    return;
                                }
                                if (newPw !== confirmPw) {
                                    showToast('Konfirmasi sandi tidak cocok. Silakan ulangi.', 'error');
                                    return;
                                }
                                
                                await Store.updateUser(userId, { password: newPw, resetToken: null });
                                showToast('Kata sandi berhasil diubah! Silakan login.', 'success');
                                window.location.hash = '#/login';
                            }
                        });
                    }, 300);
                } else {
                    showToast('Tautan atur ulang kata sandi tidak valid atau sudah digunakan.', 'error');
                    window.location.hash = '#/login';
                }
            }
        })();
    }

    // Handle Forgot Password Modal
    if (forgotBtn) {
        forgotBtn.addEventListener('click', () => {
            showModal({
                title: 'Lupa Kata Sandi?',
                content: `
                    <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                        <p style="margin: 0; font-size: 0.9rem; color: var(--text-secondary); line-height: 1.4;">Masukkan alamat email Anda di bawah ini.</p>
                        <div class="form-group" style="margin: 0;">
                            <label class="form-label font-bold text-sm block" style="margin-bottom: 4px; color: var(--accent-primary);">Alamat Email</label>
                            <input type="email" id="forgot-email" class="form-input" style="width: 100%; border: 1px solid var(--border-glass); padding: 0.75rem 1rem; border-radius: var(--radius-md);" placeholder="contoh@email.com" required>
                        </div>
                    </div>
                `,
                confirmText: 'Kirim Tautan via Whatsapp',
                cancelText: 'Batal',
                onConfirm: async () => {
                    const email = document.getElementById('forgot-email')?.value;
                    if (!email || !email.includes('@')) {
                        showToast('Silakan masukkan alamat email yang valid.', 'error');
                        return;
                    }
                    
                    const user = await Store.getUserByEmail(email);
                    if (!user) {
                        showModal({
                            title: 'Peringatan',
                            content: '<p class="text-center py-2">Alamat email belun terdaftar.</p>',
                            confirmText: 'OK',
                            cancelText: '',
                            onConfirm: () => {}
                        });
                        return;
                    }

                    const phone = user.phone || '';
                    if (!phone || phone.length < 4) {
                        showToast('Nomor HP tidak valid di database.', 'error');
                        return;
                    }

                    const last2 = phone.slice(-2);
                    const maskedPhone = 'x'.repeat(phone.length - 2) + last2;

                    showModal({
                        title: 'Verifikasi Nomor HP',
                        content: `
                            <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                                <p style="margin: 0; font-size: 0.9rem; color: var(--text-secondary); line-height: 1.4;">Nomor HP terdaftar: <strong>${maskedPhone}</strong></p>
                                <p style="margin: 0; font-size: 0.9rem; color: var(--text-secondary); line-height: 1.4;">Silakan masukkan 4 digit terakhir nomor HP Anda untuk verifikasi.</p>
                                <div class="form-group" style="margin: 0;">
                                    <input type="text" id="verify-phone-digits" class="form-input text-center" style="width: 100%; letter-spacing: 4px; font-size: 1.2rem; border: 1px solid var(--border-glass); padding: 0.75rem 1rem; border-radius: var(--radius-md);" placeholder="XXXX" maxlength="4" required>
                                </div>
                            </div>
                        `,
                        confirmText: 'Verifikasi',
                        cancelText: 'Batal',
                        onConfirm: async () => {
                            const inputDigits = document.getElementById('verify-phone-digits')?.value;
                            const actualLast4 = phone.slice(-4);

                            if (inputDigits === actualLast4) {
                                showToast(`Tautan atur ulang kata sandi telah dikirim ke: ${phone}`, 'success');
                                
                                try {
                                    let waPhone = phone.replace(/\D/g, '');
                                    if (waPhone.startsWith('0')) waPhone = '62' + waPhone.substring(1);
                                    if (!waPhone.startsWith('62')) waPhone = '62' + waPhone;
                                    
                                    const resetToken = Math.random().toString(36).substring(2, 15);
                                    await Store.updateUser(user.id, { resetToken: resetToken });
                                    
                                    const resetLink = `https://umkm-kemnaker.vercel.app/#/login?reset=${user.id}&token=${resetToken}`;
                                    const text = `Halo Kak *${user.name}*,\n\nSilakan klik tautan berikut untuk mengubah kata sandi akun e-lapak Anda:\n\n${resetLink}\n\nAbaikan pesan ini jika Anda tidak merasa meminta reset kata sandi.`;
                                    
                                    const res = await fetch(`https://projection-everything-solve-gods.trycloudflare.com/message/sendText/umkm-kemnaker`, {
                                        method: 'POST',
                                        headers: {
                                            'Content-Type': 'application/json',
                                            'apikey': 'cilebut-ONE.server:2026'
                                        },
                                        body: JSON.stringify({ number: waPhone, textMessage: { text: text } })
                                    });
                                    const resData = await res.json().catch(() => ({}));
                                    console.log('Evolution API Response (Forgot Password):', res.status, JSON.stringify(resData));
                                } catch(err) {
                                    console.error('Gagal kirim WA forgot password:', err);
                                }
                            } else {
                                showModal({
                                    title: 'Peringatan',
                                    content: '<p class="text-center py-2 text-danger font-semibold">Nomer HP tidak sesuai.</p>',
                                    confirmText: 'OK',
                                    cancelText: '',
                                    onConfirm: () => {}
                                });
                            }
                        }
                    });
                }
            });
        });
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        
        // Basic validation
        if (!email || !password) {
            errorDiv.textContent = 'Harap isi semua kolom.';
            errorDiv.classList.remove('hidden');
            return;
        }

        const result = await Auth.login(email, password);
        
        if (result.error) {
            errorDiv.textContent = result.error;
            errorDiv.classList.remove('hidden');
        } else {
            errorDiv.classList.add('hidden');
            showToast('Login berhasil!', 'success');
            Router.navigate('/');
        }
    });
}
