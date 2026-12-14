// Backend Express buat nyambungin aplikasi ke MySQL
import bcrypt from 'bcryptjs';
import cors from 'cors';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import pool from './db.js';

// Muat file .env kalau ada (untuk kunci Midtrans Sandbox demo)
const envPath = path.join(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx > 0) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

const MIDTRANS_SANDBOX_SNAP_URL = 'https://app.sandbox.midtrans.com/snap/v1/transactions';
const BCRYPT_ROUNDS = 10;
const AUTH_SECRET =
  process.env.AUTH_SECRET || crypto.createHash('sha256').update(process.cwd()).digest('hex');
const ALLOWED_ORDER_STATUSES = new Set([
  'waiting_prescription_check',
  'prescription_rejected',
  'waiting_payment',
  'processing',
  'shipped',
  'completed',
  'cancelled',
]);

// Buat dan verifikasi token sesi HMAC-SHA256 ringan
function signSessionToken(user) {
  const payload = Buffer.from(
    JSON.stringify({
      user_id: user.user_id,
      role: user.role,
      exp: Date.now() + 24 * 60 * 60 * 1000,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(req) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data?.user_id || !data?.role || (data.exp && Date.now() > data.exp)) return null;
    return data;
  } catch {
    return null;
  }
}

function requireAuth(req, res, next) {
  const user = verifySessionToken(req);
  if (!user) {
    return res.status(401).json({ ok: false, message: 'Silakan login terlebih dahulu.' });
  }
  req.authUser = user;
  next();
}

function requireAdmin(req, res, next) {
  const user = verifySessionToken(req);
  if (!user) {
    return res.status(401).json({ ok: false, message: 'Silakan login terlebih dahulu.' });
  }
  if (user.role !== 'admin') {
    return res.status(403).json({ ok: false, message: 'Akses ditolak. Khusus Admin/Apoteker.' });
  }
  req.authUser = user;
  next();
}

const app = express();
const PORT = process.env.PORT || 3001;
const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads', 'resep');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use('/uploads', express.static(path.join(process.cwd(), 'public', 'uploads')));

// Simpan data:image/... base64 ke folder public/uploads/resep agar tidak kena batas max_allowed_packet MySQL (1MB)
function savePrescriptionFile(imageDataUrl, fallbackName = 'resep.jpg') {
  if (!imageDataUrl || !imageDataUrl.startsWith('data:image/')) {
    return imageDataUrl || `/images/resep-demo.svg`;
  }
  const match = imageDataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
  if (!match) return '/images/resep-demo.svg';
  const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
  const fileName = `resep-${Date.now()}-${Math.floor(Math.random() * 1000)}.${ext}`;
  const fullPath = path.join(UPLOAD_DIR, fileName);
  fs.writeFileSync(fullPath, Buffer.from(match[2], 'base64'));
  return `/uploads/resep/${fileName}`;
}

// Cek apakah MySQL nyala
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, database: 'apotekbersama' });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

// --- Login & Daftar Akun ---

app.post('/api/auth/register', async (req, res) => {
  const { name, email, phone, password } = req.body;
  if (!name?.trim() || !email?.trim() || !phone?.trim() || !password) {
    return res.status(400).json({ ok: false, message: 'Semua kolom wajib diisi.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ ok: false, message: 'Format email tidak valid.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ ok: false, message: 'Kata sandi minimal 6 karakter.' });
  }
  try {
    const [existing] = await pool.query('SELECT user_id FROM users WHERE email = ?', [email.trim()]);
    if (existing.length > 0) {
      return res.status(409).json({ ok: false, message: 'Email sudah terdaftar.' });
    }
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const [result] = await pool.query(
      'INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      [name.trim(), email.trim(), phone.trim(), passwordHash, 'customer']
    );
    const [rows] = await pool.query(
      'SELECT user_id, name, email, phone, role, created_at FROM users WHERE user_id = ?',
      [result.insertId]
    );
    const token = signSessionToken(rows[0]);
    res.json({ ok: true, user: rows[0], token });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { identifier, password } = req.body;
  if (!identifier || !password) {
    return res.status(400).json({ ok: false, message: 'Email/HP dan kata sandi wajib diisi.' });
  }
  try {
    const clean = identifier.trim();
    const [rows] = await pool.query(
      'SELECT user_id, name, email, phone, password_hash, role, created_at FROM users WHERE email = ? OR phone = ? LIMIT 1',
      [clean, clean]
    );
    if (rows.length === 0) {
      return res.status(401).json({ ok: false, message: 'Email atau kata sandi salah.' });
    }
    const user = rows[0];
    // Verifikasi kata sandi menggunakan hash bcrypt
    const isPasswordValid =
      typeof user.password_hash === 'string' &&
      user.password_hash.startsWith('$2') &&
      (await bcrypt.compare(password, user.password_hash));
    if (!isPasswordValid) {
      return res.status(401).json({ ok: false, message: 'Email atau kata sandi salah.' });
    }
    delete user.password_hash;
    const token = signSessionToken(user);
    res.json({ ok: true, user, token });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

app.get('/api/auth/me', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT user_id, name, email, phone, role, created_at FROM users WHERE user_id = ? LIMIT 1',
      [req.authUser.user_id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, message: 'Pengguna tidak ditemukan.' });
    }
    res.json({ ok: true, user: rows[0] });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

// --- Katalog & Kelola Obat (Admin) ---

app.get('/api/products', async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM products ORDER BY product_id ASC');
    const formatted = rows.map((p) => ({
      ...p,
      price: Number(p.price),
      is_prescription_required: Boolean(p.is_prescription_required),
    }));
    res.json({ ok: true, products: formatted });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

app.post('/api/products', requireAdmin, async (req, res) => {
  const { name, category, description, price, stock, is_prescription_required, image_url } = req.body;
  if (Number(price) < 0 || Number(stock) < 0) {
    return res.status(400).json({ ok: false, message: 'Harga dan stok harus positif.' });
  }
  try {
    const [result] = await pool.query(
      'INSERT INTO products (name, category, description, price, stock, is_prescription_required, image_url) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [name, category, description || '', Number(price), Number(stock), is_prescription_required ? 1 : 0, image_url || '']
    );
    res.json({ ok: true, product_id: result.insertId });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

app.put('/api/products/:id', requireAdmin, async (req, res) => {
  const { name, category, description, price, stock, is_prescription_required } = req.body;
  if (Number(price) < 0 || Number(stock) < 0) {
    return res.status(400).json({ ok: false, message: 'Harga dan stok harus positif.' });
  }
  try {
    await pool.query(
      'UPDATE products SET name = ?, category = ?, description = ?, price = ?, stock = ?, is_prescription_required = ? WHERE product_id = ?',
      [name, category, description || '', Number(price), Number(stock), is_prescription_required ? 1 : 0, req.params.id]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

app.delete('/api/products/:id', requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM products WHERE product_id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, message: 'Produk masih terhubung dengan data pesanan.' });
  }
});

// --- Pesanan, Checkout, Resep & Bayar ---

app.get('/api/orders', async (req, res) => {
  const authUser = verifySessionToken(req);
  if (!authUser) {
    return res.json({ ok: true, orders: [] });
  }
  try {
    const [orderRows] =
      authUser.role === 'admin'
        ? await pool.query('SELECT * FROM orders ORDER BY created_at DESC, order_id DESC')
        : await pool.query(
            'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC, order_id DESC',
            [authUser.user_id]
          );
    const [itemRows] = await pool.query(
      `SELECT oi.*, p.name AS product_name, p.is_prescription_required
       FROM order_items oi
       JOIN products p ON p.product_id = oi.product_id`
    );
    const [rxRows] = await pool.query('SELECT * FROM prescriptions');
    const [payRows] = await pool.query('SELECT * FROM payments');

    const orders = orderRows.map((o) => {
      const items = itemRows
        .filter((i) => i.order_id === o.order_id)
        .map((i) => ({
          ...i,
          unit_price: Number(i.unit_price),
          is_prescription_required: Boolean(i.is_prescription_required),
        }));
      const rx = rxRows.find((r) => r.order_id === o.order_id) || null;
      const pay = payRows.find((p) => p.order_id === o.order_id) || null;
      const shippingFee = 10000;
      return {
        ...o,
        order_code: `AB-2026-${String(o.order_id).padStart(6, '0')}`,
        total: Number(o.total),
        subtotal: Math.max(0, Number(o.total) - shippingFee),
        shipping_fee: shippingFee,
        items,
        prescription: rx
          ? {
              ...rx,
              is_duplicate: Boolean(rx.is_duplicate),
              file_name: rx.image_path.startsWith('data:')
                ? 'resep-dokter.png'
                : rx.image_path.split('/').pop(),
              image_data_url: rx.image_path,
            }
          : null,
        payment: pay ? { ...pay, amount: Number(pay.amount) } : null,
      };
    });

    res.json({ ok: true, orders });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

// Simpan pesanan baru (pakai transaction biar kalau stok kurang bisa di-rollback)
app.post('/api/orders', requireAuth, async (req, res) => {
  const { shipping_address, items, prescription } = req.body;
  const userId = req.authUser.user_id;
  if (!shipping_address || !String(shipping_address).trim()) {
    return res.status(400).json({ ok: false, message: 'Alamat pengiriman wajib diisi.' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ ok: false, message: 'Keranjang pesanan tidak boleh kosong.' });
  }
  for (const item of items) {
    const qty = Number(item.quantity);
    if (!item.product_id || !Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({ ok: false, message: 'Jumlah item pesanan tidak valid.' });
    }
  }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    let subtotal = 0;
    let hasRx = false;

    for (const item of items) {
      const qty = Number(item.quantity);
      const [pRows] = await conn.query(
        'SELECT product_id, name, price, stock, is_prescription_required FROM products WHERE product_id = ? FOR UPDATE',
        [item.product_id]
      );
      if (pRows.length === 0 || pRows[0].stock < qty) {
        await conn.rollback();
        return res.status(400).json({
          ok: false,
          message: `Stok "${pRows[0]?.name || 'produk'}" tidak mencukupi.`,
        });
      }
      subtotal += Number(pRows[0].price) * qty;
      if (pRows[0].is_prescription_required) hasRx = true;
    }

    if (hasRx && (!prescription || !prescription.patient_name?.trim() || !prescription.image_hash)) {
      await conn.rollback();
      return res.status(400).json({
        ok: false,
        message: 'Pesanan dengan obat resep wajib melampirkan nama pasien dan foto resep.',
      });
    }

    const total = subtotal + 10000;
    const status = hasRx ? 'waiting_prescription_check' : 'waiting_payment';

    const [orderRes] = await conn.query(
      'INSERT INTO orders (user_id, shipping_address, total, status) VALUES (?, ?, ?, ?)',
      [userId, String(shipping_address).trim(), total, status]
    );
    const orderId = orderRes.insertId;

    for (const item of items) {
      const [pRows] = await conn.query('SELECT price FROM products WHERE product_id = ?', [item.product_id]);
      await conn.query(
        'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
        [orderId, item.product_id, item.quantity, pRows[0].price]
      );
    }

    if (hasRx && prescription) {
      // Deteksi duplikat: foto resep sama persis (image_hash), ATAU nama pasien + tanggal + obat resep sama
      const rxProductIds = items.map((i) => Number(i.product_id));
      const [dupByHash] = await conn.query(
        `SELECT prescription_id FROM prescriptions WHERE image_hash = ? AND status != 'rejected' LIMIT 1`,
        [prescription.image_hash]
      );
      let isDuplicate = dupByHash.length > 0 ? 1 : 0;

      if (!isDuplicate && rxProductIds.length > 0) {
        const placeholders = rxProductIds.map(() => '?').join(',');
        const [dupByPatientDrugDate] = await conn.query(
          `SELECT p.prescription_id
           FROM prescriptions p
           JOIN orders o ON o.order_id = p.order_id
           JOIN order_items oi ON oi.order_id = o.order_id
           WHERE LOWER(p.patient_name) = LOWER(?)
             AND p.status != 'rejected'
             AND DATE(o.created_at) = CURDATE()
             AND oi.product_id IN (${placeholders})
           LIMIT 1`,
          [prescription.patient_name, ...rxProductIds]
        );
        if (dupByPatientDrugDate.length > 0) isDuplicate = 1;
      }

      const savedImagePath = savePrescriptionFile(
        prescription.image_data_url,
        prescription.file_name
      );

      await conn.query(
        `INSERT INTO prescriptions (order_id, patient_name, image_path, image_hash, is_duplicate, status)
         VALUES (?, ?, ?, ?, ?, 'pending')`,
        [orderId, prescription.patient_name, savedImagePath, prescription.image_hash, isDuplicate]
      );
    }

    await conn.commit();
    res.json({
      ok: true,
      order_id: orderId,
      order_code: `AB-2026-${String(orderId).padStart(6, '0')}`,
      status,
      total,
    });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ ok: false, message: err.message });
  } finally {
    conn.release();
  }
});

// Buat token transaksi Midtrans Sandbox (KHUSUS mode demo/test, bukan transaksi asli)
app.post('/api/payments/midtrans/token', requireAuth, async (req, res) => {
  const { order_id, payment_channel } = req.body;
  if (!order_id) {
    return res.status(400).json({ ok: false, message: 'order_id wajib diisi.' });
  }
  try {
    const [orders] = await pool.query(
      `SELECT o.*, u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone
       FROM orders o
       JOIN users u ON u.user_id = o.user_id
       WHERE o.order_id = ? LIMIT 1`,
      [order_id]
    );
    if (orders.length === 0) {
      return res.status(404).json({ ok: false, message: 'Pesanan tidak ditemukan.' });
    }
    const order = orders[0];
    if (order.user_id !== req.authUser.user_id && req.authUser.role !== 'admin') {
      return res.status(403).json({ ok: false, message: 'Anda tidak berhak membayar pesanan ini.' });
    }
    if (order.status !== 'waiting_payment') {
      return res.status(400).json({
        ok: false,
        message: 'Pembayaran Midtrans hanya dapat dimulai saat status Menunggu Pembayaran.',
      });
    }

    const [items] = await pool.query(
      `SELECT oi.product_id, oi.quantity, oi.unit_price, p.name, p.stock
       FROM order_items oi
       JOIN products p ON p.product_id = oi.product_id
       WHERE oi.order_id = ?`,
      [order_id]
    );
    for (const item of items) {
      if (item.stock < item.quantity) {
        return res.status(400).json({
          ok: false,
          message: `Stok "${item.name}" tidak mencukupi (${item.stock} tersisa).`,
        });
      }
    }

    const orderCode = `AB-2026-${String(order.order_id).padStart(6, '0')}`;
    const grossAmount = Math.round(Number(order.total));
    const midtransOrderId = `${orderCode}-SB-${Date.now().toString().slice(-6)}`;

    const serverKey = (process.env.MIDTRANS_SERVER_KEY || '').trim();
    const clientKey = (process.env.MIDTRANS_CLIENT_KEY || '').trim();

    // Kunci harus Sandbox (SB-Mid-...) agar tidak pernah memakai transaksi asli/produksi
    if ((serverKey && !serverKey.startsWith('SB-Mid-')) || (clientKey && !clientKey.startsWith('SB-Mid-'))) {
      return res.status(400).json({
        ok: false,
        message: 'Hanya kunci Midtrans Sandbox (awalan SB-Mid-) yang diizinkan untuk demo.',
      });
    }

    if (serverKey && clientKey) {
      const auth = Buffer.from(`${serverKey}:`).toString('base64');
      const snapPayload = {
        transaction_details: {
          order_id: midtransOrderId,
          gross_amount: grossAmount,
        },
        customer_details: {
          first_name: order.customer_name,
          email: order.customer_email,
          phone: order.customer_phone,
        },
        ...(payment_channel ? { enabled_payments: [payment_channel] } : {}),
      };

      const snapRes = await fetch(MIDTRANS_SANDBOX_SNAP_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Basic ${auth}`,
        },
        body: JSON.stringify(snapPayload),
      });
      const snapData = await snapRes.json();
      if (!snapRes.ok || !snapData.token) {
        return res.status(502).json({
          ok: false,
          message: snapData.error_messages?.join(', ') || 'Gagal membuat token Midtrans Sandbox.',
        });
      }
      return res.json({
        ok: true,
        mode: 'sandbox_snap',
        token: snapData.token,
        redirect_url: snapData.redirect_url,
        client_key: clientKey,
        midtrans_order_id: midtransOrderId,
        order_code: orderCode,
        gross_amount: grossAmount,
      });
    }

    // Mode simulator Midtrans Sandbox bawaan (tanpa perlu daftar akun merchant dulu)
    res.json({
      ok: true,
      mode: 'sandbox_demo',
      token: `SB-DEMO-${midtransOrderId}`,
      client_key: null,
      midtrans_order_id: midtransOrderId,
      order_code: orderCode,
      gross_amount: grossAmount,
      customer: {
        name: order.customer_name,
        email: order.customer_email,
      },
      items: items.map((i) => ({
        name: i.name,
        quantity: i.quantity,
        price: Number(i.unit_price),
      })),
    });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

// Konfirmasi pembayaran sekaligus potong stok obat
app.post('/api/orders/:id/pay', requireAuth, async (req, res) => {
  const { payment_method, provider_reference } = req.body;
  const orderId = req.params.id;
  if (!payment_method || !String(payment_method).trim()) {
    return res.status(400).json({ ok: false, message: 'Metode pembayaran wajib dipilih.' });
  }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [orders] = await conn.query('SELECT * FROM orders WHERE order_id = ? FOR UPDATE', [orderId]);
    if (orders.length === 0) {
      await conn.rollback();
      return res.status(404).json({ ok: false, message: 'Pesanan tidak ditemukan.' });
    }
    if (orders[0].user_id !== req.authUser.user_id && req.authUser.role !== 'admin') {
      await conn.rollback();
      return res.status(403).json({ ok: false, message: 'Anda tidak berhak membayar pesanan ini.' });
    }
    if (orders[0].status !== 'waiting_payment') {
      await conn.rollback();
      return res.status(400).json({
        ok: false,
        message: 'Pembayaran hanya dapat dilakukan saat status Menunggu Pembayaran.',
      });
    }

    const [items] = await conn.query('SELECT * FROM order_items WHERE order_id = ?', [orderId]);
    for (const item of items) {
      const [pRows] = await conn.query('SELECT name, stock FROM products WHERE product_id = ? FOR UPDATE', [item.product_id]);
      if (pRows.length === 0 || pRows[0].stock < item.quantity) {
        await conn.rollback();
        return res.status(400).json({
          ok: false,
          message: `Rollback: stok "${pRows[0]?.name}" tidak mencukupi.`,
        });
      }
      await conn.query('UPDATE products SET stock = stock - ? WHERE product_id = ?', [item.quantity, item.product_id]);
    }

    const ref =
      (provider_reference && String(provider_reference).trim()) ||
      `${String(payment_method).toUpperCase().replace(/\s+/g, '')}-${Date.now().toString().slice(-6)}`;
    await conn.query(
      `INSERT INTO payments (order_id, amount, payment_method, status, provider_reference, paid_at)
       VALUES (?, ?, ?, 'paid', ?, NOW())`,
      [orderId, orders[0].total, payment_method, ref]
    );
    await conn.query("UPDATE orders SET status = 'processing' WHERE order_id = ?", [orderId]);

    await conn.commit();
    res.json({ ok: true, message: 'Pembayaran berhasil dikonfirmasi dan stok dipotong.' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ ok: false, message: err.message });
  } finally {
    conn.release();
  }
});

// Apoteker setujui atau tolak resep
app.patch('/api/orders/:id/verify-prescription', requireAdmin, async (req, res) => {
  const { decision, rejection_reason } = req.body;
  const orderId = req.params.id;
  if (decision !== 'approved' && decision !== 'rejected') {
    return res.status(400).json({ ok: false, message: 'Keputusan verifikasi tidak valid.' });
  }
  if (decision === 'rejected' && !rejection_reason?.trim()) {
    return res.status(400).json({ ok: false, message: 'Alasan penolakan wajib diisi.' });
  }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const approved = decision === 'approved';
    await conn.query(
      `UPDATE prescriptions
       SET status = ?, rejection_reason = ?, verified_by = ?, verified_at = NOW()
       WHERE order_id = ?`,
      [approved ? 'approved' : 'rejected', approved ? null : rejection_reason.trim(), req.authUser.user_id, orderId]
    );
    await conn.query('UPDATE orders SET status = ? WHERE order_id = ?', [
      approved ? 'waiting_payment' : 'prescription_rejected',
      orderId,
    ]);
    await conn.commit();
    res.json({ ok: true });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ ok: false, message: err.message });
  } finally {
    conn.release();
  }
});

// Admin update status pesanan (potong stok kalau langsung masuk Diproses tanpa /pay)
app.patch('/api/orders/:id/status', requireAdmin, async (req, res) => {
  const { status } = req.body;
  if (!ALLOWED_ORDER_STATUSES.has(status)) {
    return res.status(400).json({ ok: false, message: 'Status pesanan tidak valid.' });
  }
  const orderId = req.params.id;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [orders] = await conn.query('SELECT * FROM orders WHERE order_id = ? FOR UPDATE', [orderId]);
    if (orders.length === 0) {
      await conn.rollback();
      return res.status(404).json({ ok: false, message: 'Pesanan tidak ditemukan.' });
    }
    if (status === 'processing' && orders[0].status === 'waiting_payment') {
      const [payRows] = await conn.query('SELECT payment_id FROM payments WHERE order_id = ? LIMIT 1', [orderId]);
      if (payRows.length === 0) {
        const [items] = await conn.query('SELECT * FROM order_items WHERE order_id = ?', [orderId]);
        for (const item of items) {
          const [pRows] = await conn.query('SELECT name, stock FROM products WHERE product_id = ? FOR UPDATE', [item.product_id]);
          if (pRows.length === 0 || pRows[0].stock < item.quantity) {
            await conn.rollback();
            return res.status(400).json({
              ok: false,
              message: `Rollback: stok "${pRows[0]?.name || 'produk'}" tidak mencukupi.`,
            });
          }
          await conn.query('UPDATE products SET stock = stock - ? WHERE product_id = ?', [item.quantity, item.product_id]);
        }
      }
    }
    await conn.query('UPDATE orders SET status = ? WHERE order_id = ?', [status, orderId]);
    await conn.commit();
    res.json({ ok: true });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ ok: false, message: err.message });
  } finally {
    conn.release();
  }
});

app.listen(PORT, () => {
  console.log(`Server Apotek Bersama berjalan di http://localhost:${PORT}`);
});
