import Store from '../store.js';
import Auth from '../auth.js';
import Router from '../router.js';
import { formatRupiah, showToast } from '../utils.js';

export async function render(params) {
    if (!Auth.isLoggedIn()) {
        setTimeout(() => Router.navigate('/login'), 0);
        return `<div class="container text-center mt-5"><p>Mengarahkan ke halaman login...</p></div>`;
    }

    const cart = Store.getCart();
    if (cart.length === 0) {
        setTimeout(() => Router.navigate('/cart'), 0);
        return `<div class="container text-center mt-5"><p>Keranjang kosong. Mengarahkan...</p></div>`;
    }

    const user = await Auth.getCurrentUser() || {};
    const firstCartItem = cart[0];
    const firstProduct = firstCartItem ? await Store.getProduct(firstCartItem.productId) : null;
    const sellerId = firstProduct?.sellerId || '';
    const seller = sellerId ? (await Store.getUser(sellerId) || { name: 'Penjual', phone: '-', address: '-' }) : { name: 'Penjual', phone: '-', address: '-' };
    const sellerLapak = sellerId ? (await Store.getLapak(sellerId) || {}) : {};
    const userUnit = user.eselon2 || user.eselon1 || user.bagian || '';
    const hasSavedAddress = !!(user.address && user.address.trim());

    // Determine which payment methods are enabled (fallback to showing all if none are set)
    const hasPaymentSettings = sellerLapak && (sellerLapak.paymentTransfer || sellerLapak.paymentQris || sellerLapak.paymentCod);
    const showTransfer = !hasPaymentSettings || (sellerLapak && sellerLapak.paymentTransfer);
    const showQris = !hasPaymentSettings || (sellerLapak && sellerLapak.paymentQris);
    const showCod = !hasPaymentSettings || (sellerLapak && sellerLapak.paymentCod);

    // Pick default method
    let defaultMethod = 'transfer';
    if (!showTransfer) {
        if (showQris) defaultMethod = 'qris';
        else if (showCod) defaultMethod = 'cod';
    }
    
    let cartHtml = '';
    let total = 0;
    let itemNumber = 0;

    for (const item of cart) {
        const product = await Store.getProduct(item.productId);
        if (product) {
            itemNumber++;
            const subtotal = product.price * item.qty;
            total += subtotal;
            cartHtml += `
                <div class="cart-summary-row flex flex-between text-sm" style="padding: 2px 0; margin-bottom: 2px; line-height: 1.2;">
                    <div class="flex" style="gap: 6px; align-items: flex-start;">
                        <span class="text-gray-800 font-semibold">${itemNumber}.</span>
                        <div class="flex flex-col">
                            <span class="product-name font-semibold text-gray-800">${product.name}</span>
                            <span class="text-xs text-muted" style="margin-top: 1px;">${item.qty} x ${formatRupiah(product.price)}</span>
                        </div>
                    </div>
                    <span class="font-semibold text-gray-800 text-right" style="margin-left: auto; align-self: flex-start; padding-top: 1px;">${formatRupiah(subtotal)}</span>
                </div>
            `;
        }
    }

    return `
        <style>
            .checkout-grid {
                display: grid;
                grid-template-columns: 1fr;
                gap: 1.5rem;
            }
            @media (min-width: 768px) {
                .checkout-grid {
                    grid-template-columns: 2fr 1fr;
                }
            }
            @media (max-width: 767px) {
                .checkout-page.container {
                    padding-left: 0.75rem !important;
                    padding-right: 0.75rem !important;
                    margin-top: 1rem !important;
                }
                .checkout-section .card-body {
                    padding: 1rem !important;
                }
                .bank-details-grid {
                    grid-template-columns: max-content 10px 1fr !important;
                }
            }
        </style>
        <div class="checkout-page container mt-4 mb-5 fade-in">
            <h1 class="text-2xl font-heading font-bold mb-4 flex flex-center"><i data-lucide="package" class="mr-2 text-primary"></i> Checkout</h1>
            
            <div class="checkout-grid">
                <div class="checkout-left gap-4" style="display: flex; flex-direction: column; gap: 1rem;">
                    <!-- Ringkasan Pesanan (Order Summary) - Now First! -->
                    <div class="card checkout-section">
                        <div class="card-body">
                            <h2 class="text-xl font-heading mb-4 flex flex-center" style="margin: 0 0 1rem 0;"><span style="vertical-align:middle;">Ringkasan Pesanan</span></h2>
                            <div class="cart-summary" style="margin-bottom: 4px; padding: 0 !important; position: static !important;">
                                ${cartHtml}
                            </div>
                            <div style="border-top: 1px solid var(--border-glass); margin: 4px 0; padding-top: 4px;"></div>
                            <div class="flex flex-between text-sm" style="margin-bottom: 2px;">
                                <span class="text-muted">Subtotal</span>
                                <span class="font-semibold text-gray-800">${formatRupiah(total)}</span>
                            </div>
                            <div class="flex flex-between text-sm" style="margin-bottom: 4px;">
                                <span class="text-muted">Ongkir</span>
                                <span class="text-success font-semibold">Gratis</span>
                            </div>
                            <div class="flex flex-between text-base font-bold cart-summary-total" style="border-top: 1px dashed var(--border-glass); padding-top: 4px; margin-top: 4px;">
                                <span>Total</span>
                                <span class="text-primary">${formatRupiah(total)}</span>
                            </div>
                        </div>
                    </div>

                    <!-- Lokasi Pengiriman (Shipping Location) - Now Second! -->
                    <div class="card checkout-section">
                        <div class="card-body">
                            <div class="flex justify-between align-center mb-4 pb-2 border-b" style="display: flex; justify-content: space-between; align-items: center;">
                                <h2 class="text-xl font-heading font-bold text-gray-800 flex flex-center mb-0" style="margin: 0;"><span style="vertical-align:middle;">Lokasi Pengiriman</span></h2>
                                <button type="button" id="btn-edit-address" class="btn btn-sm btn-outline px-3 py-1.5 font-semibold text-xs flex align-center" style="border-radius: var(--radius-sm); ${hasSavedAddress ? '' : 'display: none;'}"><i data-lucide="edit" class="w-3.5 h-3.5 mr-1 inline" style="display:inline-block; vertical-align:middle;"></i> <span style="vertical-align:middle;">Edit</span></button>
                            </div>

                            <!-- Radio buttons (Always visible so user can choose method) -->
                            <div class="form-group mb-4 pb-3 border-b border-gray-100">
                                <label class="form-label font-bold text-sm block mb-2" style="color: var(--accent-primary);">Metode Penerimaan</label>
                                <div class="flex flex-col gap-2">
                                    <label class="flex align-center gap-2 cursor-pointer font-semibold text-sm">
                                        <input type="radio" name="delivery_method" value="antar" checked style="width: 1.1rem; height: 1.1rem; cursor: pointer;"> Antar ke Ruangan
                                    </label>
                                    <label class="flex align-center gap-2 cursor-pointer font-semibold text-sm">
                                        <input type="radio" name="delivery_method" value="ambil" style="width: 1.1rem; height: 1.1rem; cursor: pointer;"> Ambil Sendiri (di Ruangan Penjual)
                                    </label>
                                </div>
                            </div>

                            <!-- View Container (Read-Only) -->
                            <div id="address-view-container" class="flex flex-col gap-3 ${hasSavedAddress ? '' : 'hidden'}" 
                                 data-user-name="${user.name || ''}" 
                                 data-user-phone="${user.phone || ''}" 
                                 data-user-address="${user.address || ''}"
                                 data-seller-name="${seller.name || 'Penjual'}" 
                                 data-seller-phone="${seller.phone || ''}" 
                                 data-seller-address="${seller.address || ''}">
                                <!-- Info will be dynamically inserted here by JavaScript based on selected radio -->
                            </div>

                            <!-- Edit Container -->
                            <div id="address-edit-container" class="${hasSavedAddress ? 'hidden' : ''} pt-2">
                                <form id="checkout-address-form" class="flex flex-col gap-3">
                                    <div class="form-group" style="margin: 0;">
                                        <label class="text-xs font-semibold block mb-1">Nama Penerima</label>
                                        <input type="text" id="checkout-name" class="form-input p-2 border rounded text-sm bg-white" style="width: 100%;" value="${user.name}" required>
                                    </div>
                                    <div class="form-group" style="margin: 0;">
                                        <label class="text-xs font-semibold block mb-1">No. HP / WhatsApp (Aktif)</label>
                                        <input type="tel" id="checkout-phone" class="form-input p-2 border rounded text-sm bg-white" style="width: 100%;" value="${user.phone || ''}" required placeholder="Misal: 081234567890">
                                    </div>
                                    
                                    <div class="form-group" style="margin: 0;">
                                        <label class="text-xs font-semibold block mb-1">Unit Eselon / Bagian Ruangan</label>
                                        <input type="text" id="checkout-unit" class="form-input p-2 border rounded text-sm bg-white" style="width: 100%;" required placeholder="Bagian PEP Sekretariat Barenbang" value="${userUnit}">
                                    </div>
                                    <div class="form-group" style="margin: 0;">
                                        <label class="text-xs font-semibold block mb-1">Gedung</label>
                                        <select id="checkout-building" class="form-select p-2 border rounded text-sm bg-white cursor-pointer" style="width: 100%;" required>
                                            <option value="A">Gedung A</option>
                                            <option value="B">Gedung B</option>
                                        </select>
                                    </div>
                                    <div class="form-group" style="margin: 0;">
                                        <label class="text-xs font-semibold block mb-1">Lantai</label>
                                        <select id="checkout-floor" class="form-select p-2 border rounded text-sm bg-white cursor-pointer" style="width: 100%;" required>
                                            ${[1,2,3,4,5,6,7,8].map(l => `<option value="${l}">Lantai ${l}</option>`).join('')}
                                        </select>
                                    </div>
                                    
                                    <div class="flex gap-2 justify-end mt-2">
                                        <button type="button" id="btn-cancel-edit-address" class="btn btn-sm btn-outline py-1.5 px-3">Batal</button>
                                        <button type="button" id="btn-save-address" class="btn btn-sm btn-primary py-1.5 px-4 font-semibold text-white">Selesai</button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>

                    <!-- Metode Pembayaran (Payment Method) - Now Third! -->
                    <div class="card checkout-section">
                        <div class="card-body">
                            <h2 class="text-xl font-heading mb-4 checkout-section-title flex flex-center">Metode Pembayaran</h2>
                            
                            <!-- Hidden values or data attributes for JS to read -->
                            <div class="grid grid-3 gap-4" id="payment-options-grid" data-default-method="${defaultMethod}">
                                ${showTransfer ? `
                                <div class="payment-option card p-4 cursor-pointer border-2 rounded text-center ${defaultMethod === 'transfer' ? 'selected border-primary bg-blue-50' : 'border-gray-200'}" data-method="transfer">
                                    <i data-lucide="credit-card" class="mx-auto mb-2 text-primary w-8 h-8"></i>
                                    <div class="font-semibold text-sm">Transfer Bank</div>
                                </div>
                                ` : ''}
                                
                                ${showQris ? `
                                <div class="payment-option card p-4 cursor-pointer border-2 rounded text-center ${defaultMethod === 'qris' ? 'selected border-primary bg-blue-50' : 'border-gray-200'}" data-method="qris">
                                    <i data-lucide="qr-code" class="mx-auto mb-2 text-primary w-8 h-8"></i>
                                    <div class="font-semibold text-sm">QRIS</div>
                                </div>
                                ` : ''}
                                
                                ${showCod ? `
                                <div class="payment-option card p-4 cursor-pointer border-2 rounded text-center ${defaultMethod === 'cod' ? 'selected border-primary bg-blue-50' : 'border-gray-200'}" data-method="cod">
                                    <i data-lucide="banknote" class="mx-auto mb-2 text-primary w-8 h-8"></i>
                                    <div class="font-semibold text-sm">COD</div>
                                </div>
                                ` : ''}
                            </div>

                            <!-- Detail Pembayaran Container -->
                            <div id="payment-details-container" class="mt-4 text-sm animate-fade-in" style="padding: 0 !important; border: none !important; background: transparent !important;"
                                 data-bank-name="${sellerLapak.bankName || ''}"
                                 data-bank-no="${sellerLapak.bankAccNo || ''}"
                                 data-bank-user="${sellerLapak.bankAccName || ''}"
                                 data-qris-image="${sellerLapak.qrisImage || ''}">
                                <!-- Will be filled dynamically by afterRender -->
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Right Side - Sticky Action Box -->
                <div class="checkout-right">
                    <div class="card sticky top-24">
                        <div class="card-body text-center p-5">
                            <div class="text-muted text-sm font-semibold mb-2">Total Pembayaran</div>
                            <div class="text-3xl font-bold text-primary mb-4" style="font-size: 2rem;">${formatRupiah(total)}</div>
                            <button id="btn-buat-pesanan" class="btn btn-primary btn-block btn-lg flex flex-center justify-center py-3 text-white font-semibold hover:shadow-lg transition-all" style="width: 100%;">
                                Buat Pesanan <i data-lucide="arrow-right" class="ml-2 w-5 h-5 inline" style="display:inline-block; vertical-align:middle;"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

export async function afterRender(params) {
    if (window.lucide) window.lucide.createIcons();

    const user = (await Auth.getCurrentUser()) || {};
    const cart = Store.getCart();
    
    // Load seller information
    let seller = { name: 'Penjual', phone: '-', address: '-' };
    if (cart.length > 0) {
        const firstProduct = await Store.getProduct(cart[0].productId);
        if (firstProduct) {
            const sellerUser = await Store.getUser(firstProduct.sellerId);
            if (sellerUser) {
                seller = sellerUser;
            }
        }
    }

    const viewContainer = document.getElementById('address-view-container');
    const editContainer = document.getElementById('address-edit-container');
    const btnEditAddress = document.getElementById('btn-edit-address');
    const btnCancelEditAddress = document.getElementById('btn-cancel-edit-address');
    const btnSaveAddress = document.getElementById('btn-save-address');

    // Read attributes from container
    const sName = viewContainer?.dataset.sellerName || 'Penjual';
    const sPhone = viewContainer?.dataset.sellerPhone || '-';
    const sAddress = viewContainer?.dataset.sellerAddress || 'Gedung Kemenaker (Hubungi Penjual)';

    const updateAddressView = () => {
        const method = document.querySelector('input[name="delivery_method"]:checked')?.value || 'antar';
        if (!viewContainer || !editContainer || !btnEditAddress) return;

        if (method === 'antar') {
            const name = document.getElementById('checkout-name')?.value.trim() || '';
            const phone = document.getElementById('checkout-phone')?.value.trim() || '';
            const building = document.getElementById('checkout-building')?.value || 'A';
            const floor = document.getElementById('checkout-floor')?.value || '1';
            const unit = document.getElementById('checkout-unit')?.value.trim() || '';

            const hasProfileAddr = !!(viewContainer.dataset.userAddress && viewContainer.dataset.userAddress.trim());

            // Jika belum punya alamat profil dan belum mengisi ruangan, biarkan form input tetap terbuka
            if (!hasProfileAddr && !unit) {
                editContainer.classList.remove('hidden');
                viewContainer.classList.add('hidden');
                btnEditAddress.style.display = 'none';
                return;
            }

            // Reset to view mode
            editContainer.classList.add('hidden');
            viewContainer.classList.remove('hidden');

            // Default to profile address, but if edited, construct the new one
            let displayAddress = viewContainer.dataset.userAddress || '';
            if (name !== viewContainer.dataset.userName || phone !== viewContainer.dataset.userPhone || unit !== '') {
                displayAddress = `${unit}, Gedung ${building}, Lantai ${floor}`;
            }

            viewContainer.innerHTML = `
                <div>
                    <span class="font-bold text-xs block text-gray-500 mb-0.5">Nama Penerima</span>
                    <div class="p-2.5 border rounded-md bg-gray-50 text-gray-800 text-sm font-semibold">${name || '<em class="text-muted text-xs">Belum diisi</em>'}</div>
                </div>
                <div>
                    <span class="font-bold text-xs block text-gray-500 mb-0.5">No. HP / WhatsApp</span>
                    <div class="p-2.5 border rounded-md bg-gray-50 text-gray-800 text-sm font-semibold">${phone || '<em class="text-muted text-xs">Belum diisi</em>'}</div>
                </div>
                <div>
                    <span class="font-bold text-xs block text-gray-500 mb-0.5">Pengiriman</span>
                    <div class="p-2.5 border rounded-md bg-gray-50 text-gray-800 text-sm font-semibold" style="min-height: 50px; white-space: pre-wrap;">${displayAddress || '<em class="text-muted text-xs">Belum diisi</em>'}</div>
                </div>
            `;
            btnEditAddress.style.display = 'block';
        } else {
            // Option "ambil"
            viewContainer.innerHTML = `
                <div>
                    <span class="font-bold text-xs block text-gray-500 mb-0.5">Nama Pemilik Warung</span>
                    <div class="p-2.5 border rounded-md bg-gray-50 text-gray-800 text-sm font-semibold">${sName}</div>
                </div>
                <div>
                    <span class="font-bold text-xs block text-gray-500 mb-0.5">No. HP / WhatsApp</span>
                    <div class="p-2.5 border rounded-md bg-gray-50 text-gray-800 text-sm font-semibold">${sPhone}</div>
                </div>
                <div>
                    <span class="font-bold text-xs block text-gray-500 mb-0.5">Pengambilan</span>
                    <div class="p-2.5 border rounded-md bg-gray-50 text-gray-800 text-sm font-semibold" style="min-height: 50px; white-space: pre-wrap;">${sAddress}</div>
                </div>
            `;
            btnEditAddress.style.display = 'none';
        }
    };

    // Toggle logic
    btnEditAddress?.addEventListener('click', () => {
        viewContainer?.classList.add('hidden');
        editContainer?.classList.remove('hidden');
        if (btnEditAddress) btnEditAddress.style.display = 'none';
    });

    btnCancelEditAddress?.addEventListener('click', () => {
        editContainer?.classList.add('hidden');
        viewContainer?.classList.remove('hidden');
        if (btnEditAddress) btnEditAddress.style.display = 'block';
    });

    btnSaveAddress?.addEventListener('click', () => {
        const name = document.getElementById('checkout-name').value.trim();
        const phone = document.getElementById('checkout-phone').value.trim();
        const unit = document.getElementById('checkout-unit').value.trim();

        if (!name || !phone || !unit) {
            showToast('Harap lengkapi nama, No HP, dan Unit Kerja penerima', 'error');
            return;
        }

        updateAddressView();
    });

    // Listen to delivery method changes
    document.querySelectorAll('input[name="delivery_method"]').forEach(radio => {
        radio.addEventListener('change', updateAddressView);
    });

    // Initialize initial view
    updateAddressView();

    const updatePaymentDetails = (method) => {
        const detailsContainer = document.getElementById('payment-details-container');
        if (!detailsContainer) return;

        const bankName = detailsContainer.dataset.bankName;
        const bankNo = detailsContainer.dataset.bankNo;
        const bankUser = detailsContainer.dataset.bankUser;
        const qrisImage = detailsContainer.dataset.qrisImage;

        if (method === 'transfer') {
            detailsContainer.innerHTML = `
                <div class="font-semibold text-gray-800 mb-2"><i data-lucide="info" class="w-4 h-4 mr-1 inline" style="vertical-align:middle;"></i> <span style="vertical-align:middle;">Informasi Rekening Penjual:</span></div>
                <div class="bank-details-grid text-sm font-semibold text-gray-700" style="display: grid; grid-template-columns: max-content 15px 1fr; gap: 6px 0; align-items: center; font-family: inherit;">
                    <div style="white-space: nowrap;">Nama Bank</div>
                    <div>:</div>
                    <div class="text-gray-800" style="white-space: nowrap;">${bankName || '-'}</div>

                    <div style="white-space: nowrap;">No. Rekening</div>
                    <div>:</div>
                    <div class="text-gray-800" style="white-space: nowrap;">${bankNo || '-'}</div>

                    <div style="white-space: nowrap;">Nama Nasabah</div>
                    <div>:</div>
                    <div class="text-gray-800" style="white-space: nowrap;">${bankUser || '-'}</div>
                </div>
            `;
        } else if (method === 'qris') {
            detailsContainer.innerHTML = `
                <div class="font-semibold text-gray-800 mb-2"><i data-lucide="info" class="w-4 h-4 mr-1 inline" style="vertical-align:middle;"></i> <span style="vertical-align:middle;">Barcode QRIS Penjual:</span></div>
                <div class="text-center pt-2">
                    ${qrisImage ? `
                        <img src="${qrisImage}" alt="QRIS Penjual" style="max-width: 220px; border: 1.5px solid #e2e8f0; border-radius: 8px; margin: 0 auto; box-shadow: var(--shadow-sm);">
                        <p class="text-xs text-muted mt-2">Scan kode QRIS di atas untuk melakukan pembayaran secara instan.</p>
                    ` : `
                        <div class="p-4 text-center text-muted text-xs font-semibold">Gambar QRIS tidak tersedia. Hubungi penjual saat pengambilan.</div>
                    `}
                </div>
            `;
        } else {
            // COD
            detailsContainer.innerHTML = `
                <div class="font-semibold text-gray-800 mb-1"><i data-lucide="info" class="w-4 h-4 mr-1 inline" style="vertical-align:middle;"></i> <span style="vertical-align:middle;">Bayar di Tempat (COD):</span></div>
                <p class="text-xs text-muted">Pembayaran tunai dilakukan secara langsung ketika pesanan Anda diserahkan/diambil di ruangan.</p>
            `;
        }
        if (window.lucide) window.lucide.createIcons();
    };

    const optionsGrid = document.getElementById('payment-options-grid');
    let selectedMethod = optionsGrid?.dataset.defaultMethod || 'transfer';

    // Initialize payment details
    updatePaymentDetails(selectedMethod);

    const paymentOptions = document.querySelectorAll('.payment-option');
    
    paymentOptions.forEach(opt => {
        opt.addEventListener('click', () => {
            paymentOptions.forEach(o => {
                o.classList.remove('selected', 'border-primary', 'bg-blue-50');
                o.classList.add('border-gray-200');
            });
            opt.classList.remove('border-gray-200');
            opt.classList.add('selected', 'border-primary', 'bg-blue-50');
            selectedMethod = opt.dataset.method;
            updatePaymentDetails(selectedMethod);
        });
    });

    const showProofUploadModal = (onUploaded, onCancel, onSwitchCod, isCodAvailable = false) => {
        let modalContainer = document.getElementById('proof-modal-container');
        if (!modalContainer) {
            modalContainer = document.createElement('div');
            modalContainer.id = 'proof-modal-container';
            document.body.appendChild(modalContainer);
        }

        modalContainer.innerHTML = `
            <div class="modal-overlay" style="position:fixed;inset:0;background:rgba(0,0,0,0.6);backdrop-filter:blur(3px);z-index:9999;display:flex;align-items:center;justify-content:center;animation:fadeIn 0.2s ease-out;">
                <div class="modal-content scale-in text-left" style="background:white;border-radius:12px;width:90%;max-width:440px;box-shadow:0 20px 25px -5px rgba(0,0,0,0.1);overflow:hidden;padding: 20px;">
                    <h3 class="text-lg font-bold text-gray-900 mb-2" style="font-family: var(--font-heading);">Bukti Pembayaran</h3>
                    <p class="text-sm text-gray-600 mb-3">Silakan unggah struk pembayaran jika sudah transfer/scan QRIS. Atau, Anda dapat langsung pesan sekarang dan konfirmasi via WhatsApp.</p>
                    
                    <div style="margin-bottom: 15px;">
                        <input type="file" id="payment-proof-file" accept="image/*" class="form-input p-2 border rounded text-sm bg-white" style="width: 100%; cursor: pointer;">
                        <div id="payment-proof-preview-container" style="display: none; margin-top: 10px; text-align: center;">
                            <img id="payment-proof-preview" style="max-width: 100%; max-height: 150px; object-fit: contain; border-radius: 6px; border: 1px solid var(--border-glass);" />
                        </div>
                    </div>
                    
                    <div class="flex flex-col gap-2 pt-2 border-t border-gray-100">
                        <button type="button" id="btn-submit-proof" class="btn btn-primary w-full py-2.5 font-semibold text-white" style="border-radius: 6px; opacity: 0.5; cursor: not-allowed;" disabled>
                            Kirim dengan Bukti Bayar
                        </button>
                        <button type="button" id="btn-skip-proof" class="btn btn-outline w-full py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50" style="border-radius: 6px; border: 1px solid #d1d5db;">
                            Pesan Dulu (Kirim Bukti via WhatsApp)
                        </button>
                        ${isCodAvailable ? `
                        <button type="button" id="btn-switch-cod" class="text-xs text-primary font-semibold hover:underline text-center py-1" style="background:none; border:none; cursor:pointer;">
                            Ganti Metode ke COD (Bayar di Tempat)
                        </button>
                        ` : ''}
                        <button type="button" id="btn-cancel-proof" class="text-xs text-gray-400 hover:text-gray-600 text-center py-1 mt-1" style="background:none; border:none; cursor:pointer;">
                            Batal
                        </button>
                    </div>
                </div>
            </div>
        `;

        let base64Proof = '';

        const fileInput = modalContainer.querySelector('#payment-proof-file');
        const previewContainer = modalContainer.querySelector('#payment-proof-preview-container');
        const previewImage = modalContainer.querySelector('#payment-proof-preview');
        const btnCancel = modalContainer.querySelector('#btn-cancel-proof');
        const btnSubmit = modalContainer.querySelector('#btn-submit-proof');
        const btnSkip = modalContainer.querySelector('#btn-skip-proof');
        const btnSwitchCod = modalContainer.querySelector('#btn-switch-cod');

        fileInput?.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    const img = new Image();
                    img.onload = () => {
                        const canvas = document.createElement('canvas');
                        const MAX_WIDTH = 600;
                        const MAX_HEIGHT = 600;
                        let width = img.width;
                        let height = img.height;

                        if (width > height) {
                            if (width > MAX_WIDTH) {
                                height *= MAX_WIDTH / width;
                                width = MAX_WIDTH;
                            }
                        } else {
                            if (height > MAX_HEIGHT) {
                                width *= MAX_HEIGHT / height;
                                height = MAX_HEIGHT;
                            }
                        }
                        
                        canvas.width = width;
                        canvas.height = height;
                        const ctx = canvas.getContext('2d');
                        ctx.drawImage(img, 0, 0, width, height);
                        
                        base64Proof = canvas.toDataURL('image/jpeg', 0.6);
                        previewImage.src = base64Proof;
                        previewContainer.style.display = 'block';
                        
                        btnSubmit.disabled = false;
                        btnSubmit.style.opacity = '1';
                        btnSubmit.style.cursor = 'pointer';
                    };
                    img.onerror = () => {
                        showToast('Format foto tidak didukung, silakan coba foto lain atau pilih Pesan Dulu.', 'error');
                    };
                    img.src = event.target.result;
                };
                reader.readAsDataURL(file);
            } else {
                base64Proof = '';
                previewContainer.style.display = 'none';
                btnSubmit.disabled = true;
                btnSubmit.style.opacity = '0.5';
                btnSubmit.style.cursor = 'not-allowed';
            }
        });

        const close = () => {
            modalContainer.innerHTML = '';
        };

        btnCancel?.addEventListener('click', () => {
            close();
            if (onCancel) onCancel();
        });

        btnSwitchCod?.addEventListener('click', () => {
            close();
            if (onSwitchCod) onSwitchCod();
        });

        btnSkip?.addEventListener('click', () => {
            close();
            if (onUploaded) onUploaded(null);
        });

        btnSubmit?.addEventListener('click', () => {
            if (!base64Proof) {
                showToast('Harap pilih file bukti pembayaran terlebih dahulu', 'error');
                return;
            }
            close();
            if (onUploaded) onUploaded(base64Proof);
        });
    };

    const btnSubmit = document.getElementById('btn-buat-pesanan');
    if (btnSubmit) {
        btnSubmit.addEventListener('click', async () => {
            try {
                const methodRadios = document.getElementsByName('delivery_method');
            let deliveryType = 'antar';
            for (let r of methodRadios) {
                if (r.checked) deliveryType = r.value;
            }
            
            const name = document.getElementById('checkout-name')?.value?.trim() || user.name || '';
            const phone = document.getElementById('checkout-phone')?.value?.trim() || user.phone || '';
            const building = document.getElementById('checkout-building')?.value || 'A';
            const floor = document.getElementById('checkout-floor')?.value || '1';
            const unit = document.getElementById('checkout-unit')?.value?.trim() || '';

            const viewContainer = document.getElementById('address-view-container');
            const editContainer = document.getElementById('address-edit-container');
            const uAddress = viewContainer?.dataset.userAddress || user.address || '';

            // Validation for "antar" method (only if there is no profile address, or if they tried to customize/edit it)
            if (deliveryType === 'antar' && !uAddress && (!name || !phone || !unit)) {
                // Auto switch to edit view and focus on missing input so user sees what to fill!
                editContainer?.classList.remove('hidden');
                viewContainer?.classList.add('hidden');
                const btnEditAddr = document.getElementById('btn-edit-address');
                if (btnEditAddr) btnEditAddr.style.display = 'none';
                
                if (!unit) document.getElementById('checkout-unit')?.focus();
                else if (!phone) document.getElementById('checkout-phone')?.focus();
                else if (!name) document.getElementById('checkout-name')?.focus();

                showToast('Harap lengkapi Nama, No HP, dan Unit Kerja / Ruangan penerima', 'error');
                return;
            }

            let fullAddress = '';
            if (deliveryType === 'antar') {
                if (uAddress && (!unit || (name === viewContainer?.dataset.userName && phone === viewContainer?.dataset.userPhone))) {
                    fullAddress = `Antar ke Ruangan: ${uAddress}`;
                } else if (unit) {
                    fullAddress = `${unit}, Gedung ${building}, Lantai ${floor}`;
                } else {
                    fullAddress = `Antar ke Ruangan: ${name} (${phone})`;
                }
            } else {
                fullAddress = `Ambil Sendiri (Ruangan Penjual: ${seller.name || 'Penjual'}, HP: ${seller.phone || '-'}, Alamat: ${seller.address || 'Gedung Kemenaker'})`;
            }

            const sellerItems = {};

            // Group by seller with robust fallbacks
            for (const cartItem of cart) {
                const product = await Store.getProduct(cartItem.productId);
                const sId = product?.sellerId || seller?.id || 'default_seller';
                if (!sellerItems[sId]) {
                    sellerItems[sId] = [];
                }
                sellerItems[sId].push({
                    productId: product?.id || cartItem.productId || '',
                    name: product?.name || 'Produk',
                    price: Number(product?.price) || 0,
                    qty: Number(cartItem.qty) || 1,
                    image: (product?.image && !product.image.startsWith('data:image')) ? product.image : ''
                });
            }

            if (Object.keys(sellerItems).length === 0) {
                showToast('Keranjang belanja kosong atau produk tidak valid.', 'error');
                return;
            }

            // Kirim notifikasi WhatsApp ke penjual & pembeli via Evolution API
            const EVOLUTION_URL = 'https://projection-everything-solve-gods.trycloudflare.com';
            const EVOLUTION_APIKEY = 'cilebut-ONE.server:2026';
            const EVOLUTION_INSTANCE = 'umkm-kemnaker';

            const fetchWithTimeout = async (url, options = {}, timeoutMs = 5000) => {
                const controller = new AbortController();
                const timer = setTimeout(() => controller.abort(), timeoutMs);
                try {
                    const response = await fetch(url, { ...options, signal: controller.signal });
                    clearTimeout(timer);
                    return response;
                } catch (err) {
                    clearTimeout(timer);
                    throw err;
                }
            };

            const formatWAPhone = (rawPhone) => {
                let p = String(rawPhone || '').replace(/\D/g, '');
                if (p.startsWith('0')) p = '62' + p.slice(1);
                if (!p.startsWith('62')) p = '62' + p;
                return p;
            };

            const sendWANotification = async (sellerPhone, sellerName, orderId, items, totalPrice, buyerName, deliveryInfo, paymentMethodLabel, paymentProof = null, isTerasMOWI = false, buyerPhone = '') => {
                try {
                    const p = formatWAPhone(sellerPhone);
                    
                    let message = '';
                    if (isTerasMOWI) {
                        message = 
`🔔 *PERMINTAAN QRIS NOMINAL (TerasMOWI)*
━━━━━━━━━━━━━━━━━━━━
📋 *No. Pesanan:* ${orderId}
👤 *Pembeli:* ${buyerName}
💰 *Total Bayar: Rp ${Number(totalPrice).toLocaleString('id-ID')}*
━━━━━━━━━━━━━━━━━━━━
Silakan buat QRIS dengan nominal di atas, lalu kirimkan gambarnya melalui tautan berikut:
👉 https://umkm-kemnaker.vercel.app/#/kirim-qris?orderId=${orderId}`;
                    } else {
                        const itemList = items.map((it, i) => `  ${i+1}. ${it.name} (${it.qty}x) — Rp ${Number(it.price).toLocaleString('id-ID')}`).join('\n');
                        message = 
`🛒 *PESANAN BARU MASUK!*
━━━━━━━━━━━━━━━━━━━━
📋 *No. Pesanan:* ${orderId}
👤 *Pembeli:* ${buyerName} ${buyerPhone ? `(${buyerPhone})` : ''}
📦 *Pengiriman:* ${deliveryInfo}
💳 *Pembayaran:* ${paymentMethodLabel}

🧾 *Detail Pesanan:*
${itemList}

💰 *TOTAL BAYAR: Rp ${Number(totalPrice).toLocaleString('id-ID')}*
━━━━━━━━━━━━━━━━━━━━
Silakan cek & proses pesanan di:
🔗 https://umkm-kemnaker.vercel.app/#/dashboard`;
                    }

                    // 1. Kirim pesan teks rincian pesanan ke penjual
                    console.log('Mengirim notifikasi WA ke Penjual:', p);
                    const resText = await fetchWithTimeout(`${EVOLUTION_URL}/message/sendText/${EVOLUTION_INSTANCE}`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'apikey': EVOLUTION_APIKEY
                        },
                        body: JSON.stringify({ number: p, textMessage: { text: message } })
                    });
                    const dataText = await resText.json().catch(() => ({}));
                    console.log('Evolution API Response (Seller Text):', resText.status, dataText);

                    // 2. Jika ada bukti pembayaran (Transfer / QRIS), kirim gambar bukti ke penjual
                    if (paymentProof) {
                        const cleanBase64 = paymentProof.includes(',') ? paymentProof.split(',')[1] : paymentProof;
                        const resMedia = await fetchWithTimeout(`${EVOLUTION_URL}/message/sendMedia/${EVOLUTION_INSTANCE}`, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'apikey': EVOLUTION_APIKEY
                            },
                            body: JSON.stringify({
                                number: p,
                                mediaMessage: {
                                    mediatype: 'image',
                                    caption: `🧾 *Bukti Pembayaran:* ${orderId} (${paymentMethodLabel})`,
                                    media: cleanBase64
                                }
                            })
                        }, 15000);
                        const dataMedia = await resMedia.json().catch(() => ({}));
                        console.log('Evolution API Response (Seller Media):', resMedia.status, dataMedia);
                    }
                } catch (err) {
                    console.error('WA seller notification gagal:', err);
                }
            };

            const sendBuyerWANotification = async (buyerPhone, buyerName, sellerName, orderId, items, totalPrice, deliveryInfo, paymentMethodLabel, sellerQris = null, isTerasMOWI = false) => {
                try {
                    const p = formatWAPhone(buyerPhone);
                    const itemList = items.map((it, i) => `  ${i+1}. ${it.name} (${it.qty}x) — Rp ${Number(it.price).toLocaleString('id-ID')}`).join('\n');
                    
                    let noteText = '';
                    if (isTerasMOWI) {
                        noteText = 
`Pesanan Kakak telah kami terima dan sedang disiapkan. 

Penjual saat ini sedang membuatkan kode QRIS dengan nominal tagihan pas (*Rp ${Number(totalPrice).toLocaleString('id-ID')}*). Kode QRIS akan segera dikirimkan ke WhatsApp Kakak sebentar lagi. Mohon ditunggu ya Kak! 🙏`;
                    } else {
                        noteText = 
`Pesanan Kakak telah kami teruskan ke pihak penjual. Mohon kesediaannya untuk menunggu respon dan konfirmasi pesanan dari penjual ya Kak.`;
                    }

                    const message = 
`Halo Kak *${buyerName}*,

Terima kasih banyak sudah jajan di *${isTerasMOWI ? 'TerasMOWI' : 'UMKM Pegawai Kemnaker'}*! 🙏

📋 *No. Pesanan:* ${orderId}
🏪 *Warung/Penjual:* ${sellerName}
💳 *Pembayaran:* ${paymentMethodLabel}
📦 *Pengiriman:* ${deliveryInfo}

🧾 *Detail Pesanan:*
${itemList}

💰 *Total: Rp ${Number(totalPrice).toLocaleString('id-ID')}*
━━━━━━━━━━━━━━━━━━━━
${noteText}

Pantau status pesanan Kakak di sini:
🔗 https://umkm-kemnaker.vercel.app/#/orders`;

                    console.log('Mengirim notifikasi WA ke Pembeli:', p);
                    const resBuyer = await fetchWithTimeout(`${EVOLUTION_URL}/message/sendText/${EVOLUTION_INSTANCE}`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'apikey': EVOLUTION_APIKEY
                        },
                        body: JSON.stringify({ number: p, textMessage: { text: message } })
                    });
                    const dataBuyer = await resBuyer.json().catch(() => ({}));
                    console.log('Evolution API Response (Buyer Text):', resBuyer.status, dataBuyer);

                    // Kirim gambar QRIS ke pembeli jika tersedia (khusus warung TerasMOWI atau metode QRIS)
                    if (sellerQris) {
                        let cleanBase64 = null;
                        if (sellerQris.includes('base64,')) {
                            cleanBase64 = sellerQris.split('base64,')[1];
                        } else if (sellerQris.startsWith('data:image')) {
                            cleanBase64 = sellerQris.split(',')[1];
                        } else if (sellerQris.startsWith('/') || sellerQris.startsWith('img/')) {
                            try {
                                const resp = await fetch(sellerQris);
                                const blob = await resp.blob();
                                cleanBase64 = await new Promise((resolve) => {
                                    const reader = new FileReader();
                                    reader.onloadend = () => {
                                        const r = reader.result;
                                        resolve(r.includes('base64,') ? r.split('base64,')[1] : r);
                                    };
                                    reader.readAsDataURL(blob);
                                });
                            } catch (e) {
                                console.warn('Gagal membaca QRIS fallback:', e);
                            }
                        } else {
                            cleanBase64 = sellerQris;
                        }

                        if (cleanBase64) {
                            console.log('Mengirim gambar QRIS ke Pembeli:', p);
                            const resQris = await fetchWithTimeout(`${EVOLUTION_URL}/message/sendMedia/${EVOLUTION_INSTANCE}`, {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json',
                                    'apikey': EVOLUTION_APIKEY
                                },
                                body: JSON.stringify({
                                    number: p,
                                    mediaMessage: {
                                        mediatype: 'image',
                                        caption: `📱 *QRIS Pembayaran - ${sellerName}*\nTotal: *Rp ${Number(totalPrice).toLocaleString('id-ID')}*\n\nSilakan scan atau simpan kode QRIS di atas untuk menyelesaikan pembayaran ya Kak. 🙏`,
                                        media: cleanBase64
                                    }
                                })
                            }, 15000);
                            const dataQris = await resQris.json().catch(() => ({}));
                            console.log('Evolution API Response (Buyer QRIS Media):', resQris.status, dataQris);
                        }
                    }
                } catch (err) {
                    console.error('WA buyer notification gagal:', err);
                }
            };

            const executeCreateOrders = async (paymentProof = null, forcedMethod = null) => {
                const activePaymentMethod = forcedMethod || selectedMethod || 'cod';
                showToast('Memproses pesanan, mohon tunggu...', 'info');
                btnSubmit.disabled = true;
                btnSubmit.innerHTML = `<span style="display:inline-block; animation:spin 1s linear infinite; margin-right:8px;">⏳</span> Memproses...`;

                try {
                    // Generate custom order ID in format SO.YYYY-MM.NNNN
                    const now = new Date();
                    const yyyy = now.getFullYear();
                    const mm = String(now.getMonth() + 1).padStart(2, '0');
                    const prefix = `SO.${yyyy}-${mm}.`;
                    
                    let nextNum = 1;
                    try {
                        const allOrders = await Store.getAllOrders();
                        const allSoOrders = allOrders.filter(o => o.id && o.id.startsWith('SO.'));
                        if (allSoOrders.length > 0) {
                            const nums = allSoOrders.map(o => {
                                const parts = o.id.split('.');
                                const numStr = parts[parts.length - 1];
                                const parsed = parseInt(numStr, 10);
                                return isNaN(parsed) ? 0 : parsed;
                            });
                            nextNum = Math.max(...nums) + 1;
                        }
                    } catch(err) {
                        console.warn("Gagal mengambil semua pesanan, fallback ke ID acak:", err);
                        nextNum = Math.floor(Math.random() * 9000) + 1000;
                    }

                    const paymentLabels = { transfer: 'Transfer Bank', qris: 'QRIS', cod: 'COD / Bayar di Tempat' };
                    const paymentMethodLabel = paymentLabels[activePaymentMethod] || activePaymentMethod;

                    let serialOffset = 0;
                    const waTasks = [];

                    for (const sellerId of Object.keys(sellerItems)) {
                        const currentSerial = nextNum + serialOffset;
                        const nextNumStr = String(currentSerial).padStart(4, '0');
                        const customOrderId = `${prefix}${nextNumStr}`;
                        serialOffset++;

                        const items = sellerItems[sellerId];
                        const totalPrice = items.reduce((sum, item) => sum + (item.price * item.qty), 0);
                        
                        await Store.addOrder({
                            id: customOrderId,
                            buyerId: user.id || '',
                            sellerId: sellerId || '',
                            items: items.map(it => ({
                                productId: it.productId || '',
                                name: it.name || '',
                                price: Number(it.price) || 0,
                                qty: Number(it.qty) || 1,
                                image: it.image || ''
                            })),
                            totalPrice: totalPrice,
                            address: fullAddress,
                            paymentMethod: activePaymentMethod,
                            paymentProof: paymentProof || null,
                            orderDate: now.toLocaleDateString('id-ID', { year: 'numeric', month: '2-digit', day: '2-digit' }),
                            status: 'pending'
                        });

                        // Ambil data penjual & lapak
                        let sellerPhone = null;
                        let sellerName = 'Penjual';
                        let sellerQris = null;

                        const sellerData = await Store.getUser(sellerId);
                        const lapakData = await Store.getLapak(sellerId);

                        if (sellerData?.phone) {
                            sellerPhone = sellerData.phone;
                        } else if (lapakData?.phone) {
                            sellerPhone = lapakData.phone;
                        }

                        sellerName = lapakData?.name || sellerData?.warungName || sellerData?.name || sellerName;
                        sellerQris = lapakData?.qrisImage || null;

                        // 1. Kirim notifikasi WA ke penjual
                        const buyerPhone = phone || user.phone || document.getElementById('checkout-phone')?.value;
                        const buyerName = name || user.name || 'Pembeli';

                        // Khusus warung TerasMOWI:
                        const isTerasMOWI = sellerId === 'usr-msq0umzjm600mgebd' ||
                                            (sellerName && sellerName.toLowerCase().includes('terasmowi')) ||
                                            (sellerData?.warungName && sellerData.warungName.toLowerCase().includes('terasmowi'));

                        // Kumpulkan nomor penerima notifikasi penjual (fase checkout awal)
                        const sellerPhones = [];
                        if (isTerasMOWI) {
                            // Khusus TerasMOWI saat checkout baru masuk, notif dikirim ke 2 nomor pengelola:
                            sellerPhones.push('6285781335527', '6281289004462');
                        } else {
                            if (sellerPhone) {
                                sellerPhones.push(sellerPhone);
                            }
                        }

                        sellerPhones.forEach(phoneTarget => {
                            waTasks.push(() => sendWANotification(
                                phoneTarget,
                                sellerName,
                                customOrderId,
                                items,
                                totalPrice,
                                buyerName,
                                fullAddress,
                                paymentMethodLabel,
                                paymentProof,
                                isTerasMOWI,
                                buyerPhone
                            ));
                        });

                        // 2. Kirim notifikasi WA ke pembeli (hanya untuk warung selain TerasMOWI)
                        // Untuk warung TerasMOWI, pembeli tidak dikirimi WA pada fase 1 ini (baru dikirimi di fase 2 bersama gambar QRIS nominal)
                        if (buyerPhone && !isTerasMOWI) {
                            const qrisToSend = activePaymentMethod === 'qris' ? sellerQris : null;
                            waTasks.push(() => sendBuyerWANotification(
                                buyerPhone,
                                buyerName,
                                sellerName,
                                customOrderId,
                                items,
                                totalPrice,
                                fullAddress,
                                paymentMethodLabel,
                                qrisToSend,
                                false
                            ));
                        }
                    }

                    // Selesaikan pesanan langsung di UI agar pembeli tidak tertahan/stuck
                    Store.clearCart();
                    showToast('Pesanan berhasil dibuat!', 'success');
                    Router.navigate('/orders');

                    // Kirim notifikasi WA di background secara sekuensial dengan jeda aman
                    if (waTasks.length > 0) {
                        (async () => {
                            for (let i = 0; i < waTasks.length; i++) {
                                try {
                                    await waTasks[i]();
                                } catch (err) {
                                    console.warn('Background WA dispatch error:', err);
                                }
                                if (i < waTasks.length - 1) {
                                    await new Promise(r => setTimeout(r, 3000));
                                }
                            }
                        })();
                    }
                } catch(e) {
                    console.error("Kesalahan saat checkout:", e);
                    btnSubmit.disabled = false;
                    btnSubmit.innerHTML = `Buat Pesanan <i data-lucide="arrow-right" class="ml-2 w-5 h-5 inline" style="display:inline-block; vertical-align:middle;"></i>`;
                    if (window.lucide) window.lucide.createIcons();
                    showToast('Gagal memproses pesanan: ' + e.message, 'error');
                }
            };

            const isCodAvailable = !!document.querySelector('.payment-option[data-method="cod"]');

            if (selectedMethod === 'transfer' || selectedMethod === 'qris') {
                // Show modal for proof upload
                showProofUploadModal(
                    (base64Proof) => {
                        // Success callback
                        executeCreateOrders(base64Proof);
                    },
                    () => {
                        // Cancel callback
                        showToast('Pembuatan pesanan dibatalkan', 'info');
                    },
                    () => {
                        // Switch to COD callback
                        executeCreateOrders(null, 'cod');
                    },
                    isCodAvailable
                );
            } else {
                // COD - proceed immediately
                await executeCreateOrders();
            }
        } catch (err) {
            console.error("Kesalahan pada tombol buat pesanan:", err);
            showToast("Terjadi kesalahan: " + (err.message || err), "error");
            btnSubmit.disabled = false;
            btnSubmit.innerHTML = `Buat Pesanan <i data-lucide="arrow-right" class="ml-2 w-5 h-5 inline" style="display:inline-block; vertical-align:middle;"></i>`;
            if (window.lucide) window.lucide.createIcons();
        }
    });
    }
}
