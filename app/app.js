import Router from './router.js?v=24';
import Store from './store.js?v=24';
import { initToastContainer } from './components/toast.js?v=24';
import { renderNavbar, initNavbar } from './components/navbar.js?v=24';
import { renderFooter } from './components/footer.js?v=24';

// Import all page modules
import * as HomePage from './pages/home.js?v=24';
import * as LoginPage from './pages/login.js?v=25';
import * as RegisterPage from './pages/register.js?v=24';
import * as ProductsPage from './pages/products.js?v=24';
import * as ProductDetailPage from './pages/productDetail.js?v=24';
import * as CartPage from './pages/cart.js?v=24';
import * as CheckoutPage from './pages/checkout.js?v=26';
import * as LapakPage from './pages/lapak.js?v=24';
import * as DashboardPage from './pages/dashboard.js?v=26';
import * as OrdersPage from './pages/orders.js?v=24';
import * as ProfilePage from './pages/profile.js?v=26';
import * as ChatsPage from './pages/chats.js?v=24';
import * as ChatRoomPage from './pages/chatRoom.js?v=24';
import * as UploadQrisPage from './pages/uploadQris.js?v=25';
import * as BayarQrisPage from './pages/bayarQris.js?v=24';

// Initialize Store and Global Components
Store.init();
initToastContainer();

// Helper to create complete route renders
function createRoute(page) {
  return {
    render: async (params) => {
      const pageHtml = await page.render(params);
      const navbarHtml = await renderNavbar();
      return `
        ${navbarHtml}
        <main id="main-content" class="page-main">
          ${pageHtml}
        </main>
        ${renderFooter()}
      `;
    },
    afterRender: async (params) => {
      initNavbar();
      if (page.afterRender) await page.afterRender(params);
      // Ensure lucide icons are rendered
      if (window.lucide) lucide.createIcons();
    }
  };
}

// Define routes mapping
const routes = {
  '/': createRoute(HomePage),
  '/login': createRoute(LoginPage),
  '/register': createRoute(RegisterPage),
  '/products': createRoute(ProductsPage),
  '/product/:id': createRoute(ProductDetailPage),
  '/cart': createRoute(CartPage),
  '/checkout': createRoute(CheckoutPage),
  '/lapak/:id': createRoute(LapakPage),
  '/dashboard': createRoute(DashboardPage),
  '/orders': createRoute(OrdersPage),
  '/profile': createRoute(ProfilePage),
  '/chats': createRoute(ChatsPage),
  '/chat/:id': createRoute(ChatRoomPage),
  '/kirim-qris': createRoute(UploadQrisPage),
  '/bayar-qris': createRoute(BayarQrisPage),
};

// Start router
Router.init(routes, 'app');
