import { useState } from 'react';
import Navbar from './components/Navbar';
import { ApotekProvider, useApotek } from './context/ApotekContext';
import AdminDashboard from './pages/admin/AdminDashboard';
import AuthPage from './pages/auth/AuthPage';
import CartPage from './pages/customer/CartPage';
import CheckoutPage from './pages/customer/CheckoutPage';
import HomePage from './pages/customer/HomePage';
import OrdersPage from './pages/customer/OrdersPage';
import PaymentPage from './pages/customer/PaymentPage';
import ProductDetailPage from './pages/customer/ProductDetailPage';
import ProfilePage from './pages/customer/ProfilePage';
import SearchPage from './pages/customer/SearchPage';

// Halaman utama buat atur perpindahan menu pelanggan & admin
function AppShell() {
  const { currentUser, addToCart, dbError, syncFromBackend } = useApotek();

  const [activePage, setActivePage] = useState('home'); // 'home' | 'search' | 'detail' | 'cart' | 'checkout' | 'payment' | 'orders' | 'profile' | 'auth' | 'admin'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [paymentOrder, setPaymentOrder] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  const [flyingItems, setFlyingItems] = useState([]);
  const [cartAnimating, setCartAnimating] = useState(false);

  function showToast(msg) {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 2800);
  }

  // Animasi bulatan "+1" terbang ke ikon keranjang di atas
  function triggerFlyToCart(event, qty = 1) {
    const cartBtn = document.getElementById('navbar-cart-button');
    if (!event?.currentTarget || !cartBtn) {
      setCartAnimating(true);
      setTimeout(() => setCartAnimating(false), 450);
      return;
    }

    const startRect = event.currentTarget.getBoundingClientRect();
    const endRect = cartBtn.getBoundingClientRect();

    const startX = startRect.left + startRect.width / 2 - 18;
    const startY = startRect.top + startRect.height / 2 - 18;
    const dx = endRect.left + endRect.width / 2 - (startRect.left + startRect.width / 2);
    const dy = endRect.top + endRect.height / 2 - (startRect.top + startRect.height / 2);

    const id = Date.now() + Math.random();
    setFlyingItems((prev) => [
      ...prev,
      { id, startX, startY, dx, dy, qty, active: false },
    ]);

    // Tunggu 2 frame dulu biar posisi awalnya kebaca sebelum gerak
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setFlyingItems((prev) =>
          prev.map((item) => (item.id === id ? { ...item, active: true } : item))
        );
      });
    });

    // Jaga-jaga hapus kalau animasi selesai tapi event-nya nggak kepanggil
    setTimeout(() => {
      setFlyingItems((prev) => prev.filter((item) => item.id !== id));
    }, 800);
  }

  function handleFlyEnd(id) {
    setFlyingItems((prev) => {
      const exists = prev.some((item) => item.id === id);
      if (!exists) return prev;
      setCartAnimating(true);
      setTimeout(() => setCartAnimating(false), 420);
      return prev.filter((item) => item.id !== id);
    });
  }

  function handleQuickAdd(product, qty = 1, event = null) {
    if (!currentUser) {
      showToast('Silakan masuk atau daftar akun dulu sebelum memesan.');
      setActivePage('auth');
      return false;
    }
    const res = addToCart(product.product_id, qty);
    if (res.ok) {
      triggerFlyToCart(event, qty);
    }
    showToast(res.message);
    return res.ok;
  }

  if (activePage === 'auth') {
    return (
      <AuthPage
        onSuccess={(user) => {
          if (user?.role === 'admin') {
            setActivePage('admin');
          } else {
            setActivePage('home');
          }
        }}
        onOpenLegal={() => setActivePage('profile')}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f6fa] pb-24 md:pb-10">
      <Navbar
        activePage={activePage}
        onNavigate={setActivePage}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        cartAnimating={cartAnimating}
      />

      {/* Animasi bulatan terbang ke keranjang */}
      {flyingItems.map((item) => (
        <div
          key={item.id}
          onTransitionEnd={(e) => {
            if (e.propertyName === 'transform') handleFlyEnd(item.id);
          }}
          style={{
            left: `${item.startX}px`,
            top: `${item.startY}px`,
            transform: item.active
              ? `translate3d(${item.dx}px, ${item.dy}px, 0) scale(0.4)`
              : 'translate3d(0, 0, 0) scale(1)',
            opacity: item.active ? 0.25 : 1,
            transition:
              'transform 620ms cubic-bezier(0.22, 1, 0.36, 1), opacity 620ms ease-in',
          }}
          className="pointer-events-none fixed z-50 flex h-9 w-9 items-center justify-center rounded-full bg-[#1555c7] text-xs font-bold text-white shadow-lg ring-2 ring-white will-change-transform"
        >
          +{item.qty}
        </div>
      ))}

      {/* Pesan notifikasi singkat di pojok kanan bawah agar tidak menutupi tombol atas */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-40 rounded-[12px] bg-[#10213a] px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          {toastMessage}
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-6">
        {/* Tampilkan pesan error jelas kalau database MySQL belum terhubung */}
        {dbError && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#fecaca] bg-[#fff5f5] p-4 text-xs text-[#b4232b]">
            <div>
              <p className="font-bold">Koneksi Database Terputus</p>
              <p className="mt-0.5">{dbError}</p>
            </div>
            <button
              type="button"
              onClick={syncFromBackend}
              className="cursor-pointer rounded-[10px] bg-[#b4232b] px-3.5 py-2 font-bold text-white hover:bg-[#911b22]"
            >
              Coba Hubungkan Ulang
            </button>
          </div>
        )}
        {activePage === 'home' && (
          <HomePage
            onSelectCategory={(cat) => {
              setSelectedCategory(cat);
              setActivePage('search');
            }}
            onOpenSearch={() => setActivePage('search')}
            onOpenProduct={(product) => {
              setSelectedProduct(product);
              setActivePage('detail');
            }}
            onQuickAdd={handleQuickAdd}
          />
        )}

        {activePage === 'search' && (
          <SearchPage
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            onOpenProduct={(product) => {
              setSelectedProduct(product);
              setActivePage('detail');
            }}
            onQuickAdd={handleQuickAdd}
          />
        )}

        {activePage === 'detail' && (
          <ProductDetailPage
            product={selectedProduct}
            onBack={() => setActivePage('search')}
            onAddToCart={(product, qty, event) => {
              const ok = handleQuickAdd(product, qty, event);
              if (ok) setTimeout(() => setActivePage('cart'), 700);
            }}
          />
        )}

        {activePage === 'cart' && (
          <CartPage
            onBrowseProducts={() => setActivePage('search')}
            onProceedCheckout={() => {
              if (!currentUser) {
                showToast('Silakan masuk atau daftar akun dulu sebelum checkout.');
                setActivePage('auth');
                return;
              }
              setActivePage('checkout');
            }}
          />
        )}

        {activePage === 'checkout' && (
          <CheckoutPage
            onBack={() => setActivePage('cart')}
            onRequireLogin={() => setActivePage('auth')}
            onOrderCreated={(order, nextAction) => {
              if (nextAction === 'pay') {
                setPaymentOrder(order);
                setActivePage('payment');
              } else {
                setActivePage('orders');
              }
            }}
          />
        )}

        {activePage === 'payment' && (
          <PaymentPage
            order={paymentOrder}
            onBack={() => setActivePage('orders')}
            onPaymentSuccess={() => setActivePage('orders')}
          />
        )}

        {activePage === 'orders' && (
          <OrdersPage
            onOpenPayment={(order) => {
              setPaymentOrder(order);
              setActivePage('payment');
            }}
            onBrowseCatalog={() => setActivePage('search')}
          />
        )}

        {activePage === 'profile' && (
          <ProfilePage
            onOpenAuth={() => setActivePage('auth')}
            onOpenAdmin={() => setActivePage('admin')}
          />
        )}

        {activePage === 'admin' && (
          <AdminDashboard onBackToStore={() => setActivePage('home')} />
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ApotekProvider>
      <AppShell />
    </ApotekProvider>
  );
}
