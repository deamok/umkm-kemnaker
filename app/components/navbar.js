import Auth from '../auth.js?v=24';
import Store from '../store.js?v=24';

/**
 * Header utama + menu mobile + bottom navigation.
 * Dirender ulang setiap rute oleh app.js.
 */
export async function renderNavbar() {
  const user = await Auth.getCurrentUser();
  const cartCount = user ? Store.getCartCount() : 0;
  const currentHash = window.location.hash.slice(1) || '/';

  const isActive = (path, exact = false) => {
    if (path === '/') return currentHash === '/' ? 'is-active' : '';
    return (exact ? currentHash === path : currentHash.startsWith(path)) ? 'is-active' : '';
  };

  const avatarHtml = user?.avatar?.startsWith('data:image')
    ? `<img src="${user.avatar}" alt="">`
    : (user?.avatar || '👤');

  const authArea = user
    ? `
      <a href="#/chats" class="header-icon hide-mobile" title="Chat" aria-label="Chat">
        <i data-lucide="message-square"></i>
      </a>
      <a href="#/cart" class="header-icon" title="Keranjang" aria-label="Keranjang">
        <i data-lucide="shopping-bag"></i>
        ${cartCount > 0 ? `<span class="header-icon__badge">${cartCount}</span>` : ''}
      </a>
      <div class="user-menu">
        <button class="user-menu__btn" id="user-menu-btn" type="button" aria-haspopup="menu" aria-expanded="false">
          <span class="user-menu__avatar">${avatarHtml}</span>
          <span class="user-menu__name">${(user.name || 'Akun').split(' ')[0]}</span>
          <i data-lucide="chevron-down" style="width:14px;height:14px;color:var(--muted);"></i>
        </button>
        <div class="dropdown-panel hidden" id="user-dropdown" role="menu">
          <a href="#/profile" class="dropdown-item"><i data-lucide="user"></i> Profil saya</a>
          <a href="#/orders" class="dropdown-item"><i data-lucide="package"></i> Pesanan saya</a>
          <a href="#/chats" class="dropdown-item"><i data-lucide="message-square"></i> Chat</a>
          <a href="#/dashboard" class="dropdown-item"><i data-lucide="store"></i> Dashboard warung</a>
          <div class="dropdown-divider"></div>
          <button class="dropdown-item dropdown-item--danger" id="logout-btn" type="button">
            <i data-lucide="log-out"></i> Keluar
          </button>
        </div>
      </div>
    `
    : `
      <a href="#/login" class="btn btn-outline btn-sm">Masuk</a>
      <a href="#/register" class="btn btn-primary btn-sm hide-mobile">Daftar</a>
    `;

  const navLinks = `
    <a href="#/" class="site-nav__link ${isActive('/')}">Beranda</a>
    <a href="#/products" class="site-nav__link ${isActive('/products')}">Katalog</a>
    ${user ? `
      <a href="#/orders" class="site-nav__link ${isActive('/orders')}">Pesanan</a>
      <a href="#/chats" class="site-nav__link ${isActive('/chat')}">Chat</a>
      <a href="#/dashboard" class="site-nav__link ${isActive('/dashboard')}">Dashboard Warung</a>
    ` : `
      <a href="#/register" class="site-nav__link">Buka Warung</a>
    `}
  `;

  const mobileLinks = `
    <a href="#/" class="mobile-menu__link"><i data-lucide="home"></i> Beranda</a>
    <a href="#/products" class="mobile-menu__link"><i data-lucide="store"></i> Katalog produk</a>
    ${user ? `
      <a href="#/orders" class="mobile-menu__link"><i data-lucide="package"></i> Pesanan saya</a>
      <a href="#/cart" class="mobile-menu__link"><i data-lucide="shopping-bag"></i> Keranjang${cartCount > 0 ? ` (${cartCount})` : ''}</a>
      <a href="#/chats" class="mobile-menu__link"><i data-lucide="message-square"></i> Chat</a>
      <a href="#/dashboard" class="mobile-menu__link"><i data-lucide="layout-dashboard"></i> Dashboard warung</a>
      <a href="#/profile" class="mobile-menu__link"><i data-lucide="user"></i> Profil saya</a>
    ` : `
      <a href="#/login" class="mobile-menu__link"><i data-lucide="log-in"></i> Masuk</a>
      <a href="#/register" class="mobile-menu__link"><i data-lucide="user-plus"></i> Daftar akun</a>
    `}
  `;

  return `
    <header class="site-header">
      <div class="announce">
        <div class="container announce__inner">
          <span class="announce__text">Marketplace internal pegawai Kemnaker.</span>
        </div>
      </div>

      <div class="site-header__main">
        <div class="container site-header__inner">
          <a href="#/" class="brand" aria-label="UMKM Kemnaker — beranda">
            <img src="img/umkm-wordmark.png" alt="UMKM Kemnaker" class="brand__wordmark">
          </a>

          <form class="header-search" id="nav-search-form" role="search">
            <i data-lucide="search" class="header-search__icon"></i>
            <input type="search" id="nav-search-input" class="search-input" placeholder="Cari jajanan, minuman, atau warung…" autocomplete="off">
          </form>

          <div class="header-actions">
            <button type="button" class="header-icon hide-mobile" id="theme-toggle-btn" title="Ganti tema" aria-label="Ganti tema">
              <i data-lucide="moon" id="theme-icon-moon"></i>
              <i data-lucide="sun" id="theme-icon-sun" style="display:none;"></i>
            </button>
            ${authArea}
            <button type="button" class="header-icon nav-toggle" id="mobile-menu-btn" aria-label="Buka menu" aria-expanded="false">
              <i data-lucide="menu"></i>
            </button>
          </div>
        </div>
      </div>

      <nav class="site-nav" aria-label="Navigasi utama">
        <div class="container site-nav__inner">
          ${navLinks}
        </div>
      </nav>

      <div class="mobile-menu hidden" id="mobile-menu">
        <div class="mobile-menu__head">
          <span class="mobile-menu__title">Menu</span>
          <button type="button" class="btn-icon" id="mobile-menu-close" aria-label="Tutup menu">
            <i data-lucide="x" style="width:20px;height:20px;"></i>
          </button>
        </div>
        <form id="nav-search-form-mobile" role="search" style="margin-bottom:12px;">
          <div class="search-bar">
            <i data-lucide="search" style="position:absolute;left:14px;top:50%;transform:translateY(-50%);width:17px;height:17px;color:var(--muted);"></i>
            <input type="search" id="nav-search-input-mobile" class="search-input" placeholder="Cari jajanan…">
          </div>
        </form>
        ${mobileLinks}
        <div class="mobile-menu__foot">
          <p style="margin-bottom:4px;">Hotline <strong>0857 8133 5527</strong></p>
          <p>Marketplace internal pegawai Kementerian Ketenagakerjaan.</p>
        </div>
      </div>
    </header>

    <nav class="bottom-nav" aria-label="Navigasi cepat">
      <a href="#/" class="bottom-nav__item ${isActive('/')}">
        <i data-lucide="home"></i><span>Beranda</span>
      </a>
      <a href="#/products" class="bottom-nav__item ${isActive('/products')}">
        <i data-lucide="store"></i><span>Katalog</span>
      </a>
      <a href="#/cart" class="bottom-nav__item ${isActive('/cart')}" style="position:relative;">
        <i data-lucide="shopping-bag"></i><span>Keranjang</span>
        ${cartCount > 0 ? `<span class="header-icon__badge">${cartCount}</span>` : ''}
      </a>
      <a href="#/orders" class="bottom-nav__item ${isActive('/orders')}">
        <i data-lucide="package"></i><span>Pesanan</span>
      </a>
      <a href="${user ? '#/profile' : '#/login'}" class="bottom-nav__item ${isActive('/profile')}">
        <i data-lucide="user"></i><span>Akun</span>
      </a>
    </nav>
  `;
}

export function initNavbar() {
  // Bersihkan listener dokumen dari render sebelumnya agar tidak menumpuk
  // setiap kali pindah halaman (penyebab memory leak pada SPA).
  initNavbar._abort?.abort();
  initNavbar._abort = new AbortController();
  const { signal } = initNavbar._abort;
  signal.addEventListener('abort', () => {
    document.body.style.overflow = '';
  });

  const menuBtn = document.getElementById('user-menu-btn');
  const dropdown = document.getElementById('user-dropdown');
  const logoutBtn = document.getElementById('logout-btn');
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  const mobileMenuClose = document.getElementById('mobile-menu-close');
  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  const iconSun = document.getElementById('theme-icon-sun');
  const iconMoon = document.getElementById('theme-icon-moon');

  // Tema
  if (themeToggleBtn) {
    const applyTheme = (theme) => {
      document.documentElement.setAttribute('data-theme', theme);
      localStorage.setItem('elapak_theme', theme);
      if (iconSun) iconSun.style.display = theme === 'light' ? 'block' : 'none';
      if (iconMoon) iconMoon.style.display = theme === 'light' ? 'none' : 'block';
    };

    applyTheme(document.documentElement.getAttribute('data-theme') || 'light');

    themeToggleBtn.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      applyTheme(next);
    });
  }

  // Dropdown akun
  if (menuBtn && dropdown) {
    const close = () => {
      dropdown.classList.add('hidden');
      menuBtn.setAttribute('aria-expanded', 'false');
    };

    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = dropdown.classList.contains('hidden');
      dropdown.classList.toggle('hidden', !willOpen);
      menuBtn.setAttribute('aria-expanded', String(willOpen));
    });

    document.addEventListener('click', close, { signal });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
    }, { signal });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      Auth.logout();
      window.location.hash = '#/';
      window.location.reload();
    });
  }

  // Menu mobile
  const openMenu = () => {
    mobileMenu?.classList.remove('hidden');
    mobileMenuBtn?.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  };
  const closeMenu = () => {
    mobileMenu?.classList.add('hidden');
    mobileMenuBtn?.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  };

  mobileMenuBtn?.addEventListener('click', openMenu);
  mobileMenuClose?.addEventListener('click', closeMenu);
  mobileMenu?.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenu();
  }, { signal });

  // Pencarian
  const handleSearch = (e, inputId) => {
    e.preventDefault();
    const query = document.getElementById(inputId)?.value.trim();
    if (query) {
      closeMenu();
      window.location.hash = `#/products?q=${encodeURIComponent(query)}`;
    }
  };

  document.getElementById('nav-search-form')?.addEventListener('submit', (e) => handleSearch(e, 'nav-search-input'));
  document.getElementById('nav-search-form-mobile')?.addEventListener('submit', (e) => handleSearch(e, 'nav-search-input-mobile'));

  if (window.lucide) window.lucide.createIcons();
}
