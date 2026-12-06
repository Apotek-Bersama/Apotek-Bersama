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
  // Peta ID sementara (Date.now) -> order_id asli dari MySQL agar bayar langsung setelah checkout berhasil
  const tempToRealOrderIdRef = useRef(new Map());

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
        fetch('/api/products'),
        fetch('/api/orders'),
      ]);
      const prodData = await prodRes.json();
      const ordData = await ordRes.json();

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

  // Daftar akun baru langsung ke MySQL
  function registerCustomer({ name, email, phone, password }) {
    if (!backendOnline) {
      return { ok: false, message: DB_OFFLINE_MSG };
    }
    const exists = users.some(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (exists) {
      return { ok: false, message: 'Email sudah terdaftar. Silakan gunakan email lain.' };
    }
    const newUser = {
      user_id: Date.now(),
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      password_hash: password,
      role: 'customer',
      created_at: new Date().toISOString(),
    };
    setUsers((prev) => [...prev, newUser]);
    setCurrentUser(newUser);
    fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, phone, password }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.ok && data.user) setCurrentUser(data.user);
      })
      .catch(() => {
        setBackendOnline(false);
        setDbError(DB_OFFLINE_MSG);
      });
    return { ok: true, user: newUser };
  }

  // Login & logout (terhubung ke tabel users MySQL)
  function loginUser(identifier, password) {
    if (!backendOnline) {
      return { ok: false, message: DB_OFFLINE_MSG };
    }
    const cleanId = identifier.trim().toLowerCase();
    const isCustomerDemo =
      (cleanId === 'justin@email.com' || cleanId === '+62 812-3456-7890') &&
      password === 'pelanggan123';
    const isAdminDemo =
      (cleanId === 'admin@apotekbersama.id' || cleanId === '+62 811-9988-7766') &&
      password === 'admin123';

    let found = users.find(
      (u) =>
        (u.email.toLowerCase() === cleanId || u.phone === identifier.trim()) &&
        u.password_hash === password
    );

    if (!found && isCustomerDemo) {
      found = {
        user_id: 1,
        name: 'Justin David',
        email: 'justin@email.com',
        phone: '+62 812-3456-7890',
        role: 'customer',
      };
    } else if (!found && isAdminDemo) {
      found = {
        user_id: 2,
        name: 'Apt. Aurel Arrazaq',
        email: 'admin@apotekbersama.id',
        phone: '+62 811-9988-7766',
        role: 'admin',
      };
    }

    if (!found) {
      return { ok: false, message: 'Email atau kata sandi yang Anda masukkan salah.' };
    }
    setCurrentUser(found);
    fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.ok && data.user) setCurrentUser(data.user);
      })
      .catch(() => {
        setBackendOnline(false);
        setDbError(DB_OFFLINE_MSG);
      });
    return { ok: true, user: found };
  }

  function logoutUser() {
    setCurrentUser(null);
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

    fetch('/api/orders', {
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

  // Konfirmasi bayar dan potong stok obat
  function confirmPayment(orderId, paymentMethod) {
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

      // Kurangi stok fisik (pastikan nggak minus)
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

      // Simpan data pembayaran dan ubah status ke Diproses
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
                  provider_reference: `${paymentMethod.toUpperCase().replace(/\s+/g, '')}-${Date.now().toString().slice(-6)}`,
                  paid_at: new Date().toISOString(),
                },
              }
            : order
        )
      );

      fetch(`/api/orders/${targetOrder.order_id}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payment_method: paymentMethod }),
      })
        .then(() => syncFromBackend())
        .catch(() => {
          setBackendOnline(false);
          setDbError(DB_OFFLINE_MSG);
        });

      return {
        ok: true,
        message: 'Pembayaran berhasil dikonfirmasi. Pesanan sedang diproses.',
      };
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
      fetch(`/api/orders/${orderId}/verify-prescription`, {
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
      fetch(`/api/orders/${orderId}/status`, {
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
      fetch(`/api/products/${productInput.product_id}`, {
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
    fetch('/api/products', {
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
    fetch(`/api/products/${productId}`, { method: 'DELETE' }).catch(() => {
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
