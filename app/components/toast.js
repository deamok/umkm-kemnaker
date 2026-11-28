/**
 * Toast notifikasi. Styling ada di css/components.css (.toast-*).
 */
export function initToastContainer() {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }
  container.classList.add('toast-container');

  window.addEventListener('show-toast', (e) => {
    const { message, type } = e.detail || {};
    showToastNotification(message, type);
  });
}

export function showToastNotification(message, type = 'info', duration = 3200) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const icons = { success: 'check-circle', error: 'x-circle', info: 'info' };
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', 'status');

  toast.innerHTML = `
    <i data-lucide="${icons[type] || icons.info}" style="width:18px;height:18px;flex:none;color:${type === 'error' ? 'var(--red)' : type === 'success' ? 'var(--green)' : 'var(--gold-deep)'};"></i>
    <div class="toast-content"></div>
    <button type="button" class="toast-close" aria-label="Tutup notifikasi">
      <i data-lucide="x" style="width:15px;height:15px;"></i>
    </button>
  `;

  // Teks dimasukkan sebagai textContent agar aman dari HTML injection.
  toast.querySelector('.toast-content').textContent = String(message ?? '');

  container.appendChild(toast);
  if (window.lucide) window.lucide.createIcons({ nodes: [toast] });

  const dismiss = () => {
    if (!toast.parentElement) return;
    toast.classList.add('toast-exit');
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(8px)';
    setTimeout(() => toast.remove(), 220);
  };

  toast.querySelector('.toast-close')?.addEventListener('click', dismiss);
  setTimeout(dismiss, duration);
}
