// State global aplikasi: langsung terhubung ke server MySQL (npm run server).
// Kalau database/backend belum nyala, tampilkan pesan error.
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { INITIAL_ADDRESSES } from '../data/initialData';

const ApotekContext = createContext(null);

const DB_OFFLINE_MSG =
  'Database MySQL belum terhubung. Pastikan MySQL (XAMPP/Laragon) aktif dan jalankan "npm run server".';

export function ApotekProvider({ children }) {
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [addresses, setAddresses] = useState(INITIAL_ADDRESSES);
  const [cartItems, setCartItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [backendOnline, setBackendOnline] = useState(false);
  const [dbError, setDbError] = useState('');
  const [dbLoading, setDbLoading] = useState(true);

  // Penanda transaksi aktif supaya klik ganda nggak motong stok dua kali
  const productsRef = useRef(products);
  const ordersRef = useRef(orders);
  const activeTxRef = useRef(new Set());
  const authTokenRef = useRef(
    typeof window !== 'undefined' ? window.sessionStorage.getItem('apotek_token') || '' : ''
  );
  // Peta ID sementara (Date.now) -> order_id asli dari MySQL agar bayar langsung setelah checkout berhasil
  const tempToRealOrderIdRef = useRef(new Map());

  function setAuthToken(token) {
    authTokenRef.current = token || '';
    if (typeof window !== 'undefined') {
      if (token) window.sessionStorage.setItem('apotek_token', token);
      else window.sessionStorage.removeItem('apotek_token');
    }
  }

  function authFetch(url, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (authTokenRef.current) {
      headers.Authorization = `Bearer ${authTokenRef.current}`;
    }
    return fetch(url, { ...options, headers });
  }

  // Ambil data langsung dari server MySQL (wajib terhubung)
  async function syncFromBackend() {
    setDbLoading(true);
    try {
      const healthRes = await fetch('/api/health');
      const health = await healthRes.json();
      if (!healthRes.ok || !health.ok) {
        throw new Error(health.message || DB_OFFLINE_MSG);
      }

      const [prodRes, ordRes] = await Promise.all([
        authFetch('/api/products'),
        authFetch('/api/orders'),
      ]);
      const prodData = await prodRes.json();
      const ordData = await ordRes.json();

      if (authTokenRef.current) {
        const meRes = await authFetch('/api/auth/me');
        if (meRes.ok) {
          const meData = await meRes.json();
          if (meData.ok && meData.user) setCurrentUser(meData.user);
        } else if (meRes.status === 401) {
          setAuthToken('');
          setCurrentUser(null);
        }
      }

      if (prodData.ok && Array.isArray(prodData.products)) {
        setProducts(prodData.products);
      }
      if (ordData.ok && Array.isArray(ordData.orders)) {
        setOrders(ordData.orders);
      }
      setBackendOnline(true);
      setDbError('');
    } catch {
      setBackendOnline(false);
      setDbError(DB_OFFLINE_MSG);
    } finally {
      setDbLoading(false);
    }
  }

  useEffect(() => {
    syncFromBackend();
  }, []);

  useEffect(() => {
    productsRef.current = products;
  }, [products]);

  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  // Daftar akun baru langsung ke MySQL (kata sandi di-hash bcrypt di server)
  async function registerCustomer({ name, email, phone, password }) {
    if (!backendOnline) {
      return { ok: false, message: DB_OFFLINE_MSG };
    }
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        return { ok: false, message: data.message || 'Gagal mendaftar.' };
      }
      setAuthToken(data.token);
      setUsers((prev) => [...prev, data.user]);
      setCurrentUser(data.user);
      syncFromBackend();
      return { ok: true, user: data.user };
    } catch {
      setBackendOnline(false);
      setDbError(DB_OFFLINE_MSG);
      return { ok: false, message: DB_OFFLINE_MSG };
    }
  }

  // Login pelanggan atau admin lewat verifikasi bcrypt di server MySQL
  async function loginUser(identifier, password) {
    if (!backendOnline) {
      return { ok: false, message: DB_OFFLINE_MSG };
    }
    if (!identifier?.trim() || !password) {
      return { ok: false, message: 'Email/HP dan kata sandi wajib diisi.' };
    }
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.user) {
        return { ok: false, message: data.message || 'Email atau kata sandi yang Anda masukkan salah.' };
      }
      setAuthToken(data.token);
      setCurrentUser(data.user);
      syncFromBackend();
      return { ok: true, user: data.user };
    } catch {
      setBackendOnline(false);
      setDbError(DB_OFFLINE_MSG);
      return { ok: false, message: DB_OFFLINE_MSG };
    }
  }

  function logoutUser() {
    setAuthToken('');
    setCurrentUser(null);
    setOrders([]);
  }

  // Tambah & atur isi keranjang
  function addToCart(productId, qty = 1) {
    const product = productsRef.current.find((p) => p.product_id === productId);
    if (!product || product.stock <= 0) {
      return { ok: false, message: 'Stok obat habis.' };
    }

    let limitExceeded = false;
    setCartItems((prev) => {
      const existing = prev.find((item) => item.product_id === productId);
      const nextQty = (existing ? existing.quantity : 0) + qty;
      if (nextQty > product.stock) {
        limitExceeded = true;
        return prev;
      }
      if (existing) {
        return prev.map((item) =>
          item.product_id === productId
            ? { ...item, quantity: nextQty, is_selected: true }
            : item
        );
      }
      return [
        ...prev,
        {
          cart_item_id: Date.now() + Math.random(),
          product_id: productId,
          quantity: qty,
          is_selected: true,
        },
      ];
    });

    if (limitExceeded) {
      return {
        ok: false,
        message: `Stok maksimal tersedia hanya ${product.stock} unit.`,
      };
    }
    return { ok: true, message: `${product.name} ditambahkan ke keranjang.` };
  }

  function updateCartQty(cartItemId, delta) {
    const target = cartItems.find((i) => i.cart_item_id === cartItemId);
    if (!target) return { ok: false };
    const product = products.find((p) => p.product_id === target.product_id);
    const nextQty = target.quantity + delta;

    if (nextQty <= 0) {
      setCartItems((prev) => prev.filter((i) => i.cart_item_id !== cartItemId));
      return { ok: true };
    }
    if (product && nextQty > product.stock) {
      return {
        ok: false,
        message: `Maksimal stok ${product.name} adalah ${product.stock} unit.`,
      };
    }

    setCartItems((prev) =>
      prev.map((i) => (i.cart_item_id === cartItemId ? { ...i, quantity: nextQty } : i))
    );
    return { ok: true };
  }

  function toggleCartItem(cartItemId) {
    setCartItems((prev) =>
      prev.map((i) =>
        i.cart_item_id === cartItemId ? { ...i, is_selected: !i.is_selected } : i
      )
    );
  }

  function toggleSelectAllCart(checked) {
    setCartItems((prev) => prev.map((i) => ({ ...i, is_selected: checked })));
  }

  function removeCartItem(cartItemId) {
    setCartItems((prev) => prev.filter((i) => i.cart_item_id !== cartItemId));
  }

  // Cek duplikat: foto resep sama persis (imageHash), ATAU nama pasien + tanggal + obat resep sama
  function checkDuplicatePrescription(imageHash, patientName, rxProductIds = []) {
    if (!imageHash) return false;
    const cleanPatient = (patientName || '').trim().toLowerCase();
    const todayStr = new Date().toDateString();

    return orders.some((order) => {
      if (!order.prescription || order.prescription.status === 'rejected') return false;
      if (order.prescription.image_hash === imageHash) return true;

      if (!cleanPatient || rxProductIds.length === 0) return false;
      const samePatient =
        order.prescription.patient_name.toLowerCase() === cleanPatient;
      const sameDate = new Date(order.created_at).toDateString() === todayStr;
      const sameMedicine = (order.items || []).some((item) =>
        rxProductIds.includes(item.product_id)
      );
      return samePatient && sameDate && sameMedicine;
    });
  }

  // Proses checkout & buat pesanan baru
  function createOrder({ shippingAddress, prescriptionData }) {
    if (!backendOnline) {
      return { ok: false, message: DB_OFFLINE_MSG };
    }
    if (!currentUser) {
      return { ok: false, message: 'Silakan login terlebih dahulu.' };
    }
    if (!shippingAddress || shippingAddress.trim().length < 10) {
      return { ok: false, message: 'Alamat pengiriman belum diisi lengkap.' };
    }

    const selectedItems = cartItems.filter((i) => i.is_selected);
    if (selectedItems.length === 0) {
      return { ok: false, message: 'Pilih minimal 1 produk di keranjang.' };
    }

    // Cek stok tiap obat dulu sebelum bikin order
    for (const item of selectedItems) {
      const product = products.find((p) => p.product_id === item.product_id);
      if (!product || product.stock < item.quantity) {
        return {
          ok: false,
          message: `Stok "${product?.name || 'produk'}" tidak mencukupi (tersisa ${product?.stock ?? 0}).`,
        };
      }
    }

    const orderItems = selectedItems.map((item, idx) => {
      const product = products.find((p) => p.product_id === item.product_id);
      return {
        order_item_id: Date.now() + idx,
        product_id: product.product_id,
        product_name: product.name,
        quantity: item.quantity,
        unit_price: product.price,
        is_prescription_required: product.is_prescription_required,
      };
    });

    const hasPrescriptionItem = orderItems.some((i) => i.is_prescription_required);
    if (hasPrescriptionItem) {
      if (!prescriptionData?.image_data_url || !prescriptionData?.patient_name?.trim()) {
        return {
          ok: false,
          message: 'Pesanan mengandung obat wajib resep. Unggah foto resep dan isi nama pasien.',
        };
      }
    }

    const subtotal = orderItems.reduce((sum, i) => sum + i.quantity * i.unit_price, 0);
    const shippingFee = 10000; // Ongkir flat Rp10.000
    const total = subtotal + shippingFee;

    const rxProductIds = orderItems
      .filter((i) => i.is_prescription_required)
      .map((i) => i.product_id);
    const isDuplicate = hasPrescriptionItem
      ? checkDuplicatePrescription(
          prescriptionData.image_hash,
          prescriptionData.patient_name,
          rxProductIds
        )
      : false;

    const newOrder = {
      order_id: Date.now(),
      order_code: `AB-2026-${String(Math.floor(100000 + Math.random() * 900000))}`,
      user_id: currentUser.user_id,
      shipping_address: shippingAddress,
      subtotal,
      shipping_fee: shippingFee,
      total,
      status: hasPrescriptionItem ? 'waiting_prescription_check' : 'waiting_payment',
      created_at: new Date().toISOString(),
      items: orderItems,
      prescription: hasPrescriptionItem
        ? {
            prescription_id: Date.now() + 1,
            patient_name: prescriptionData.patient_name.trim(),
            file_name: prescriptionData.file_name,
            image_data_url: prescriptionData.image_data_url,
            image_hash: prescriptionData.image_hash,
            is_duplicate: isDuplicate,
            status: 'pending',
            rejection_reason: '',
            verified_by: null,
            verified_at: null,
          }
        : null,
      payment: null,
    };

    setOrders((prev) => [newOrder, ...prev]);
    // Hapus item yang sudah di-checkout dari keranjang
    setCartItems((prev) => prev.filter((i) => !i.is_selected));

    authFetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: currentUser.user_id,
        shipping_address: shippingAddress,
        items: orderItems.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
        prescription: hasPrescriptionItem ? newOrder.prescription : null,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (!data.ok) {
          setDbError(data.message || 'Gagal menyimpan pesanan ke database.');
          return syncFromBackend();
        }
        if (data.order_id) {
          tempToRealOrderIdRef.current.set(newOrder.order_id, data.order_id);
        }
        return syncFromBackend();
      })
      .catch(() => {
        setBackendOnline(false);
        setDbError(DB_OFFLINE_MSG);
      });

    return { ok: true, order: newOrder };
  }

  // Minta token Midtrans Sandbox (otomatis resolve ID order asli kalau baru checkout)
  async function createMidtransSandboxToken(orderId, paymentChannel) {
    if (!backendOnline) {
      return { ok: false, message: DB_OFFLINE_MSG };
    }
    let resolvedOrderId = tempToRealOrderIdRef.current.get(orderId) || orderId;
    // Tunggu sebentar kalau order baru saja dibuat dan request POST /api/orders masih jalan
    for (let i = 0; i < 15 && resolvedOrderId > 1_000_000_000_000; i += 1) {
      await new Promise((r) => setTimeout(r, 150));
      resolvedOrderId = tempToRealOrderIdRef.current.get(orderId) || orderId;
    }
    try {
      const res = await authFetch('/api/payments/midtrans/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id: resolvedOrderId, payment_channel: paymentChannel }),
      });
      return await res.json();
    } catch {
      return { ok: false, message: DB_OFFLINE_MSG };
    }
  }

  // Konfirmasi bayar dan potong stok obat
  async function confirmPayment(orderId, paymentMethod, providerReference = '') {
    if (!backendOnline) {
      return { ok: false, message: DB_OFFLINE_MSG };
    }
    const resolvedOrderId = tempToRealOrderIdRef.current.get(orderId) || orderId;
    // Kunci transaksi biar klik dobel nggak kepotong dua kali
    const txKey = `pay-${resolvedOrderId}`;
    if (activeTxRef.current.has(txKey)) {
      return { ok: false, message: 'Pembayaran sedang diproses, mohon tunggu.' };
    }
    activeTxRef.current.add(txKey);

    try {
      const targetOrder = ordersRef.current.find(
        (o) => o.order_id === resolvedOrderId || o.order_id === orderId
      );
      if (!targetOrder) return { ok: false, message: 'Pesanan tidak ditemukan.' };
      if (targetOrder.status !== 'waiting_payment') {
        return {
          ok: false,
          message:
            'Pembayaran hanya dapat dilakukan setelah resep disetujui (status Menunggu Pembayaran).',
        };
      }

      // Cek semua stok dulu; kalau ada satu aja kurang, batalin semua
      const latestProducts = productsRef.current;
      for (const item of targetOrder.items) {
        const product = latestProducts.find((p) => p.product_id === item.product_id);
        if (!product || product.stock < item.quantity) {
          return {
            ok: false,
            message: `Transaksi dibatalkan (rollback): stok "${product?.name}" tidak mencukupi.`,
          };
        }
      }

      const ref =
        (providerReference && String(providerReference).trim()) ||
        `${paymentMethod.toUpperCase().replace(/\s+/g, '')}-${Date.now().toString().slice(-6)}`;

      const payRes = await authFetch(`/api/orders/${targetOrder.order_id}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payment_method: paymentMethod,
          provider_reference: ref,
        }),
      });
      const payData = await payRes.json();
      if (!payRes.ok || !payData.ok) {
        return {
          ok: false,
          message: payData.message || 'Gagal mengonfirmasi pembayaran.',
        };
      }

      // Kurangi stok fisik & simpan status pembayaran setelah server berhasil commit
      if (!targetOrder.stock_deducted) {
        setProducts((prev) =>
          prev.map((product) => {
            const ordered = targetOrder.items.find(
              (i) => i.product_id === product.product_id
            );
            return ordered
              ? { ...product, stock: Math.max(0, product.stock - ordered.quantity) }
              : product;
          })
        );
      }

      setOrders((prev) =>
        prev.map((order) =>
          order.order_id === targetOrder.order_id
            ? {
                ...order,
                status: 'processing',
                stock_deducted: true,
                payment: {
                  payment_id: Date.now(),
                  amount: order.total,
                  payment_method: paymentMethod,
                  status: 'paid',
                  provider_reference: ref,
                  paid_at: new Date().toISOString(),
                },
              }
            : order
        )
      );

      syncFromBackend();
      return {
        ok: true,
        message: 'Pembayaran berhasil dikonfirmasi. Pesanan sedang diproses.',
      };
    } catch {
      setBackendOnline(false);
      setDbError(DB_OFFLINE_MSG);
      return { ok: false, message: DB_OFFLINE_MSG };
    } finally {
      setTimeout(() => activeTxRef.current.delete(txKey), 500);
    }
  }

  // Apoteker setujui atau tolak resep
  function verifyPrescription(orderId, decision, rejectionReason = '') {
    if (!backendOnline) {
      return { ok: false, message: DB_OFFLINE_MSG };
    }
    if (decision === 'rejected' && !rejectionReason.trim()) {
      return { ok: false, message: 'Alasan penolakan wajib diisi.' };
    }

    setOrders((prev) =>
      prev.map((order) => {
        if (order.order_id !== orderId || !order.prescription) return order;
        const approved = decision === 'approved';
        return {
          ...order,
          status: approved ? 'waiting_payment' : 'prescription_rejected',
          prescription: {
            ...order.prescription,
            status: approved ? 'approved' : 'rejected',
            rejection_reason: approved ? '' : rejectionReason.trim(),
            verified_by: currentUser?.name || 'Admin/Apoteker',
            verified_at: new Date().toISOString(),
          },
        };
      })
    );
    if (backendOnline) {
      authFetch(`/api/orders/${orderId}/verify-prescription`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision,
          rejection_reason: rejectionReason,
          verified_by: currentUser?.user_id || 2,
        }),
      }).catch(() => {});
    }
    return {
      ok: true,
      message:
        decision === 'approved'
          ? 'Resep disetujui. Pelanggan kini dapat melakukan pembayaran.'
          : 'Resep ditolak beserta alasan penolakan.',
    };
  }

  // Admin ubah status pesanan
  function updateOrderStatus(orderId, nextStatus) {
    if (!backendOnline) {
      return { ok: false, message: DB_OFFLINE_MSG };
    }
    const targetOrder = ordersRef.current.find((o) => o.order_id === orderId);
    if (!targetOrder) return { ok: false, message: 'Pesanan tidak ditemukan.' };

    // Kalau diubah ke "processing" dan stoknya belum dipotong, potong stok sekarang
    const shouldDeduct =
      nextStatus === 'processing' && !targetOrder.stock_deducted && !targetOrder.payment;

    if (shouldDeduct) {
      const latestProducts = productsRef.current;
      for (const item of targetOrder.items) {
        const product = latestProducts.find((p) => p.product_id === item.product_id);
        if (!product || product.stock < item.quantity) {
          return {
            ok: false,
            message: `Rollback: stok fisik "${product?.name}" tidak mencukupi (${product?.stock ?? 0} unit).`,
          };
        }
      }
      setProducts((prev) =>
        prev.map((product) => {
          const ordered = targetOrder.items.find(
            (i) => i.product_id === product.product_id
          );
          return ordered
            ? { ...product, stock: Math.max(0, product.stock - ordered.quantity) }
            : product;
        })
      );
    }

    setOrders((prev) =>
      prev.map((order) =>
        order.order_id === orderId
          ? {
              ...order,
              status: nextStatus,
              stock_deducted: order.stock_deducted || shouldDeduct,
            }
          : order
      )
    );
    if (backendOnline) {
      authFetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      }).catch(() => {});
    }
    return { ok: true, message: 'Status pesanan berhasil diperbarui.' };
  }

  // Tambah, edit, dan hapus data obat (Admin)
  function saveProduct(productInput) {
    if (!backendOnline) {
      return { ok: false, message: DB_OFFLINE_MSG };
    }
    const price = Number(productInput.price);
    const stock = Number(productInput.stock);
    if (Number.isNaN(price) || price < 0 || Number.isNaN(stock) || stock < 0) {
      return { ok: false, message: 'Harga dan stok harus berupa angka positif.' };
    }

    if (productInput.product_id) {
      setProducts((prev) =>
        prev.map((p) =>
          p.product_id === productInput.product_id
            ? { ...p, ...productInput, price, stock }
            : p
        )
      );
      authFetch(`/api/products/${productInput.product_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...productInput, price, stock }),
      }).catch(() => {
        setBackendOnline(false);
        setDbError(DB_OFFLINE_MSG);
      });
      return { ok: true, message: 'Data obat berhasil diperbarui.' };
    }

    const newProduct = {
      ...productInput,
      product_id: Date.now(),
      price,
      stock,
      created_at: new Date().toISOString(),
    };
    setProducts((prev) => [newProduct, ...prev]);
    authFetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...productInput, price, stock }),
    })
      .then(() => syncFromBackend())
      .catch(() => {
        setBackendOnline(false);
        setDbError(DB_OFFLINE_MSG);
      });
    return { ok: true, message: 'Obat baru berhasil ditambahkan ke katalog.' };
  }

  function deleteProduct(productId) {
    if (!backendOnline) {
      setDbError(DB_OFFLINE_MSG);
      return;
    }
    setProducts((prev) => prev.filter((p) => p.product_id !== productId));
    authFetch(`/api/products/${productId}`, { method: 'DELETE' }).catch(() => {
      setBackendOnline(false);
      setDbError(DB_OFFLINE_MSG);
    });
  }

  // Simpan & pilih alamat utama
  function saveAddress(addrInput) {
    if (addrInput.address_id) {
      setAddresses((prev) =>
        prev.map((a) => {
          if (a.address_id === addrInput.address_id) return { ...a, ...addrInput };
          return addrInput.is_primary ? { ...a, is_primary: false } : a;
        })
      );
      return;
    }
    const newAddr = {
      ...addrInput,
      address_id: Date.now(),
      user_id: currentUser?.user_id || 1,
    };
    setAddresses((prev) => {
      const cleaned = newAddr.is_primary
        ? prev.map((a) => ({ ...a, is_primary: false }))
        : prev;
      return [newAddr, ...cleaned];
    });
  }

  function setPrimaryAddress(addressId) {
    setAddresses((prev) =>
      prev.map((a) => ({ ...a, is_primary: a.address_id === addressId }))
    );
  }

  // Refresh ulang data dari MySQL
  function resetDemoData() {
    syncFromBackend();
  }

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const lowStockProducts = products.filter((p) => p.stock < 5);

  return (
    <ApotekContext.Provider
      value={{
        users,
        currentUser,
        products,
        addresses,
        cartItems,
        orders,
        totalCartCount,
        lowStockProducts,
        backendOnline,
        dbError,
        dbLoading,
        syncFromBackend,
        registerCustomer,
        loginUser,
        logoutUser,
        addToCart,
        updateCartQty,
        toggleCartItem,
        toggleSelectAllCart,
        removeCartItem,
        checkDuplicatePrescription,
        createOrder,
        createMidtransSandboxToken,
        confirmPayment,
        verifyPrescription,
        updateOrderStatus,
        saveProduct,
        deleteProduct,
        saveAddress,
        setPrimaryAddress,
        resetDemoData,
      }}
    >
      {children}
    </ApotekContext.Provider>
  );
}

export function useApotek() {
  const ctx = useContext(ApotekContext);
  if (!ctx) {
    throw new Error('useApotek harus dipanggil di dalam <ApotekProvider>');
  }
  return ctx;
}
