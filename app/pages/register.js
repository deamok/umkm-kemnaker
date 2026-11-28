import Auth from '../auth.js?v=24';
import Router from '../router.js?v=24';
import { showToast } from '../utils.js?v=24';

export function render() {
    return `
        <style>
            .register-card {
                position: relative;
                max-width: 468px;
                padding: 32px 32px 26px;
                border-radius: 28px;
                background:
                    radial-gradient(circle at 100% 0, rgba(232, 163, 62, 0.09), transparent 14rem),
                    var(--paper);
                box-shadow: var(--shadow-md);
                overflow: hidden;
            }

            .register-card::before {
                content: '';
                position: absolute;
                top: 0;
                right: 0;
                left: 0;
                height: 4px;
                background: linear-gradient(90deg, var(--gold), var(--green-2) 55%, var(--green));
            }

            .register-brand {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 11px;
                margin-bottom: 20px;
            }

            .register-brand__logo {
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

            .register-brand__logo img {
                width: 100%;
                height: 100%;
                object-fit: contain;
                padding: 3px;
            }

            .register-brand__text {
                display: flex;
                flex-direction: column;
                line-height: 1.1;
            }

            .register-brand__text strong {
                font-family: var(--font-heading);
                font-size: 20px;
                font-weight: 600;
                letter-spacing: -0.02em;
                color: var(--ink);
            }

            .register-brand__text small {
                color: var(--muted);
                font-size: 11px;
                font-weight: 800;
                letter-spacing: 0.16em;
                text-transform: uppercase;
            }

            .register-heading {
                margin-bottom: 22px;
                text-align: center;
            }

            .register-heading .auth-title {
                margin: 6px 0 6px;
                color: var(--ink);
            }

            .register-heading .auth-title em {
                color: var(--green);
                font-style: italic;
                font-weight: 600;
            }

            .register-subtitle {
                max-width: 320px;
                margin: 0 auto;
                color: var(--muted);
                font-size: 13.5px;
                line-height: 1.6;
            }

            .register-form {
                display: flex;
                flex-direction: column;
                gap: 14px;
            }

            .register-form .form-group {
                margin-bottom: 0;
            }

            .register-field {
                position: relative;
            }

            .register-field__icon {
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

            .register-field .form-input {
                min-height: 48px;
                padding-left: 42px;
            }

            .register-field:focus-within .register-field__icon {
                color: var(--green);
            }

            .register-form .form-row {
                margin: 0;
            }

            .register-form .form-hint {
                margin-top: 1px;
                padding-left: 2px;
            }

            #register-error {
                margin-bottom: 15px;
            }

            .register-submit {
                min-height: 50px;
                margin-top: 3px;
                font-size: 15px;
            }

            .register-footer {
                margin-top: 20px;
                padding-top: 18px;
                border-top: 1px solid var(--line);
            }

            .register-footer p {
                color: var(--muted);
                font-size: 13px;
            }

            .register-footer__link {
                color: var(--green);
                font-weight: 800;
                text-decoration: underline;
                text-decoration-color: rgba(31, 90, 66, 0.28);
                text-underline-offset: 3px;
                transition: color var(--transition-fast), text-decoration-color var(--transition-fast);
            }

            .register-footer__link:hover {
                color: var(--green-2);
                text-decoration-color: currentColor;
            }

            .register-note {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 7px;
                max-width: 380px;
                color: var(--muted);
                font-size: 11.5px;
                font-weight: 600;
                line-height: 1.5;
                text-align: center;
            }

            .register-note svg {
                width: 14px;
                height: 14px;
                flex: none;
                color: var(--gold-deep);
            }

            @media (max-width: 640px) {
                .register-card {
                    padding: 25px 21px 21px;
                    border-radius: 24px;
                }

                .register-brand {
                    margin-bottom: 16px;
                }

                .register-heading {
                    margin-bottom: 18px;
                }

                .register-heading .auth-title {
                    font-size: 27px;
                }

                .register-form .form-row {
                    grid-template-columns: minmax(0, 1fr);
                }
            }
        </style>
        <div class="auth-page fade-in">
            <div class="register-shell flex flex-col items-center gap-4" style="width: 100%; max-width: 490px;">
                <div class="auth-card register-card">
                    <div class="register-brand">
                        <img src="img/umkm-wordmark.png" alt="UMKM Kemnaker" class="auth-wordmark">
                    </div>

                    <div class="register-heading">
                        <span class="eyebrow">Gabung yuuk</span>
                        <h1 class="auth-title">Buat akun <em>baru</em></h1>
                        <p class="register-subtitle">Satu akun untuk jajan dari rekan kantor sekaligus buka warung sendiri.</p>
                    </div>

                    <div id="register-error" class="form-error hidden" role="alert"></div>

                    <form id="register-form" class="register-form">
                        <div class="form-group">
                            <label for="reg-name" class="form-label">Nama Lengkap</label>
                            <div class="register-field">
                                <i data-lucide="user" class="register-field__icon"></i>
                                <input type="text" id="reg-name" required class="form-input" placeholder="Nama sesuai akun kantor" autocomplete="name">
                            </div>
                        </div>

                        <div class="form-group">
                            <label for="reg-email" class="form-label">Email</label>
                            <div class="register-field">
                                <i data-lucide="mail" class="register-field__icon"></i>
                                <input type="email" id="reg-email" required class="form-input" placeholder="nama@kemnaker.go.id" autocomplete="email">
                            </div>
                        </div>

                        <div class="form-group">
                            <label for="reg-phone" class="form-label">No. Handphone</label>
                            <div class="register-field">
                                <i data-lucide="phone" class="register-field__icon"></i>
                                <input type="tel" id="reg-phone" required class="form-input" placeholder="08xxxxxxxxxx" autocomplete="tel">
                            </div>
                            <span class="form-hint">Dipakai untuk konfirmasi pesanan dan pemulihan sandi.</span>
                        </div>

                        <div class="form-row">
                            <div class="form-group">
                                <label for="reg-password" class="form-label">Password</label>
                                <div class="register-field">
                                    <i data-lucide="lock" class="register-field__icon"></i>
                                    <input type="password" id="reg-password" required minlength="6" class="form-input" placeholder="Minimal 6 karakter" autocomplete="new-password">
                                </div>
                            </div>

                            <div class="form-group">
                                <label for="reg-confirm" class="form-label">Konfirmasi Password</label>
                                <div class="register-field">
                                    <i data-lucide="lock" class="register-field__icon"></i>
                                    <input type="password" id="reg-confirm" required class="form-input" placeholder="Ketik ulang password" autocomplete="new-password">
                                </div>
                            </div>
                        </div>

                        <button type="submit" class="btn btn-primary btn-block register-submit">
                            Daftar sekarang
                            <i data-lucide="arrow-right" style="width:17px;height:17px;"></i>
                        </button>
                    </form>

                    <div class="register-footer">
                        <p>Sudah punya akun? <a href="#/login" class="register-footer__link">Masuk di sini</a></p>
                    </div>
                </div>

                <p class="register-note">
                    <i data-lucide="shield-check"></i>
                    Khusus pegawai Kemnaker &middot; gratis sepenuhnya
                </p>
            </div>
        </div>
    `;
}

export function afterRender() {
    if (Auth.isLoggedIn()) {
        Router.navigate('/');
        return;
    }

    const form = document.getElementById('register-form');
    const errorDiv = document.getElementById('register-error');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const name = document.getElementById('reg-name').value;
        const email = document.getElementById('reg-email').value;
        const phone = document.getElementById('reg-phone').value;
        const password = document.getElementById('reg-password').value;
        const confirm = document.getElementById('reg-confirm').value;
        
        if (password !== confirm) {
            errorDiv.textContent = 'Konfirmasi password tidak cocok.';
            errorDiv.classList.remove('hidden');
            return;
        }

        if (password.length < 6) {
            errorDiv.textContent = 'Password minimal 6 karakter.';
            errorDiv.classList.remove('hidden');
            return;
        }

        const result = await Auth.register({ name, email, password, phone });
        
        if (result.error) {
            errorDiv.textContent = result.error;
            errorDiv.classList.remove('hidden');
        } else {
            errorDiv.classList.add('hidden');
            showToast('Registrasi berhasil!', 'success');
            Router.navigate('/');
        }
    });
}
