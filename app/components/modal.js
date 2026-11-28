/**
 * Modal serbaguna. Memakai komponen .modal-* dari css/components.css.
 */
export function showModal({ title, content, confirmText = 'Ya', cancelText = 'Batal', onConfirm, showCancel = true }) {
  let container = document.getElementById('modal-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'modal-container';
    document.body.appendChild(container);
  }

  container.innerHTML = `
    <div class="modal-overlay" id="modal-overlay">
      <div class="modal-content" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div class="modal-header">
          <h3 id="modal-title"></h3>
          <button type="button" class="btn-icon modal-close-btn" aria-label="Tutup">
            <i data-lucide="x" style="width:18px;height:18px;"></i>
          </button>
        </div>
        <div class="modal-body" id="modal-body"></div>
        <div class="modal-footer">
          ${showCancel ? `<button type="button" class="btn btn-outline" id="modal-cancel">${cancelText}</button>` : ''}
          <button type="button" class="btn btn-primary" id="modal-confirm">${confirmText}</button>
        </div>
      </div>
    </div>
  `;

  // Judul & isi dimasukkan sebagai HTML (konten modal memang markup), judul di-escape.
  container.querySelector('#modal-title').textContent = title;
  container.querySelector('#modal-body').innerHTML = content;

  if (window.lucide) window.lucide.createIcons({ nodes: [container] });

  const overlay = container.querySelector('#modal-overlay');

  overlay.addEventListener('click', (e) => {
    if (e.target.id === 'modal-overlay') closeModal();
  });

  container.querySelector('.modal-close-btn')?.addEventListener('click', closeModal);
  container.querySelector('#modal-cancel')?.addEventListener('click', closeModal);

  container.querySelector('#modal-confirm')?.addEventListener('click', () => {
    if (onConfirm) onConfirm();
    closeModal();
  });

  const onKey = (e) => {
    if (e.key === 'Escape') {
      closeModal();
      document.removeEventListener('keydown', onKey);
    }
  };
  document.addEventListener('keydown', onKey);

  // Fokus ke tombol utama agar bisa dioperasikan dengan keyboard.
  setTimeout(() => container.querySelector('#modal-confirm')?.focus(), 50);
}

export function closeModal() {
  const container = document.getElementById('modal-container');
  if (container) container.innerHTML = '';
}
