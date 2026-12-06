// Backend Express buat nyambungin aplikasi ke MySQL
import cors from 'cors';
import express from 'express';
import fs from 'fs';
import path from 'path';
import pool from './db.js';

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
  if (!name || !email || !phone || !password) {
    return res.status(400).json({ ok: false, message: 'Semua kolom wajib diisi.' });
  }
  try {
    const [existing] = await pool.query('SELECT user_id FROM users WHERE email = ?', [email.trim()]);
    if (existing.length > 0) {
      return res.status(409).json({ ok: false, message: 'Email sudah terdaftar.' });
    }
    const [result] = await pool.query(
      'INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      [name.trim(), email.trim(), phone.trim(), password, 'customer']
    );
    const [rows] = await pool.query(
      'SELECT user_id, name, email, phone, role, created_at FROM users WHERE user_id = ?',
      [result.insertId]
    );
    res.json({ ok: true, user: rows[0] });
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
    // Cocokin password (atau pakai password demo kalau dari seed SQL)
    const isDemoMatch =
      (user.email === 'justin@email.com' && password === 'pelanggan123') ||
      (user.email === 'admin@apotekbersama.id' && password === 'admin123');
    if (user.password_hash !== password && !isDemoMatch) {
      return res.status(401).json({ ok: false, message: 'Email atau kata sandi salah.' });
    }
    delete user.password_hash;
    res.json({ ok: true, user });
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

app.post('/api/products', async (req, res) => {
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

app.put('/api/products/:id', async (req, res) => {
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

app.delete('/api/products/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM products WHERE product_id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, message: 'Produk masih terhubung dengan data pesanan.' });
  }
});

// --- Pesanan, Checkout, Resep & Bayar ---

app.get('/api/orders', async (_req, res) => {
  try {
    const [orderRows] = await pool.query('SELECT * FROM orders ORDER BY created_at DESC, order_id DESC');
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
app.post('/api/orders', async (req, res) => {
  const { user_id, shipping_address, items, prescription } = req.body;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    let subtotal = 0;
    let hasRx = false;

    for (const item of items) {
      const [pRows] = await conn.query(
        'SELECT product_id, name, price, stock, is_prescription_required FROM products WHERE product_id = ? FOR UPDATE',
        [item.product_id]
      );
      if (pRows.length === 0 || pRows[0].stock < item.quantity) {
        await conn.rollback();
        return res.status(400).json({
          ok: false,
          message: `Stok "${pRows[0]?.name || 'produk'}" tidak mencukupi.`,
        });
      }
      subtotal += Number(pRows[0].price) * item.quantity;
      if (pRows[0].is_prescription_required) hasRx = true;
    }

    const total = subtotal + 10000;
    const status = hasRx ? 'waiting_prescription_check' : 'waiting_payment';

    const [orderRes] = await conn.query(
      'INSERT INTO orders (user_id, shipping_address, total, status) VALUES (?, ?, ?, ?)',
      [user_id, shipping_address, total, status]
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

// Konfirmasi pembayaran sekaligus potong stok obat
app.post('/api/orders/:id/pay', async (req, res) => {
  const { payment_method } = req.body;
  const orderId = req.params.id;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [orders] = await conn.query('SELECT * FROM orders WHERE order_id = ? FOR UPDATE', [orderId]);
    if (orders.length === 0 || orders[0].status !== 'waiting_payment') {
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

    const ref = `${String(payment_method).toUpperCase().replace(/\s+/g, '')}-${Date.now().toString().slice(-6)}`;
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
app.patch('/api/orders/:id/verify-prescription', async (req, res) => {
  const { decision, rejection_reason, verified_by } = req.body;
  const orderId = req.params.id;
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
      [approved ? 'approved' : 'rejected', approved ? null : rejection_reason.trim(), verified_by || null, orderId]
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

// Admin update status pesanan
app.patch('/api/orders/:id/status', async (req, res) => {
  const { status } = req.body;
  try {
    await pool.query('UPDATE orders SET status = ? WHERE order_id = ?', [status, req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server Apotek Bersama berjalan di http://localhost:${PORT}`);
});
