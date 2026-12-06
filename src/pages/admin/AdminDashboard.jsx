import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  FileCheck2,
  LayoutDashboard,
  Package,
  Pencil,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { BrandMark } from '../../components/BrandLogo';
import NoticeBox from '../../components/NoticeBox';
import { useApotek } from '../../context/ApotekContext';
import { formatDateTime, formatRupiah, ORDER_STATUS_META } from '../../utils/format';

// Halaman Dashboard Admin & Apoteker (ringkasan, kelola obat, verifikasi resep, dan pesanan masuk)

const MENU_ITEMS = [
  { id: 'overview', label: 'Ringkasan', Icon: LayoutDashboard },
  { id: 'products', label: 'Manajemen Obat', Icon: Package },
  { id: 'prescriptions', label: 'Verifikasi Resep', Icon: FileCheck2 },
  { id: 'orders', label: 'Pesanan Masuk', Icon: ClipboardList },
];

export default function AdminDashboard({ onBackToStore }) {
  const {
    currentUser,
    products,
    orders,
    lowStockProducts,
    saveProduct,
    deleteProduct,
    verifyPrescription,
    updateOrderStatus,
  } = useApotek();

  const [activeTab, setActiveTab] = useState('overview');
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'danger', text: string }

  // State form tambah/edit obat
  const [editingProduct, setEditingProduct] = useState(null);
  const [formState, setFormState] = useState({
    name: '',
    category: 'Obat',
    type_label: '',
    price: '',
    stock: '',
    is_prescription_required: false,
    description: '',
  });

  // State alasan penolakan resep & popup validasi per-order
  const [rejectionReasons, setRejectionReasons] = useState({});
  const [rejectionErrorOrderId, setRejectionErrorOrderId] = useState(null);

  // Hanya admin/apoteker yang boleh masuk halaman ini
  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="mx-auto max-w-md rounded-[20px] border border-[#fecaca] bg-white p-7 text-center">
        <NoticeBox variant="danger" title="Akses Ditolak (NFR-02)">
          Halaman Dashboard Admin hanya dapat diakses oleh akun dengan peran{' '}
          <strong>Admin / Apoteker</strong>.
        </NoticeBox>
        <button
          type="button"
          onClick={onBackToStore}
          className="mt-4 cursor-pointer rounded-[12px] bg-[#1555c7] px-5 py-2.5 text-xs font-bold text-white"
        >
          Kembali ke Beranda
        </button>
      </div>
    );
  }

  const prescriptionQueue = orders.filter(
    (o) => o.status === 'waiting_prescription_check' && o.prescription
  );

  function openAddForm() {
    setEditingProduct('new');
    setFormState({
      name: '',
      category: 'Obat',
      type_label: 'Obat bebas',
      price: '',
      stock: '',
      is_prescription_required: false,
      description: '',
    });
  }

  function openEditForm(product) {
    setEditingProduct(product);
    setFormState({
      product_id: product.product_id,
      name: product.name,
      category: product.category,
      type_label: product.type_label || '',
      price: String(product.price),
      stock: String(product.stock),
      is_prescription_required: product.is_prescription_required,
      description: product.description || '',
    });
  }

  function handleSaveProduct(e) {
    e.preventDefault();
    const res = saveProduct(formState);
    if (!res.ok) {
      setFeedback({ type: 'danger', text: res.message });
      return;
    }
    setFeedback({ type: 'success', text: res.message });
    setEditingProduct(null);
  }

  function handleVerify(orderId, decision) {
    const reason = rejectionReasons[orderId] || '';
    if (decision === 'rejected' && !reason.trim()) {
      setRejectionErrorOrderId(orderId);
      setFeedback(null);
      return;
    }
    setRejectionErrorOrderId(null);
    const res = verifyPrescription(orderId, decision, reason);
    setFeedback({ type: res.ok ? 'success' : 'danger', text: res.message });
  }

  function handleStatusChange(orderId, nextStatus) {
    const res = updateOrderStatus(orderId, nextStatus);
    setFeedback({ type: res.ok ? 'success' : 'danger', text: res.message });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-4">
      {/* Sidebar Navigasi Admin (Desktop) & Tab (Mobile) */}
      <aside className="rounded-[18px] border border-[#a8b7cc] bg-white p-4 lg:col-span-1 lg:h-fit">
        <div className="mb-4 flex items-center gap-2.5 rounded-[14px] bg-gradient-to-r from-[#e8f0fe] to-[#f0f7ff] p-3">
          <BrandMark className="h-8 w-8 shrink-0" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#1555c7]">
              Panel Operasional
            </p>
            <h1 className="text-base font-bold text-[#10213a]">Dashboard Admin</h1>
          </div>
        </div>

        <nav className="flex flex-row gap-2 overflow-x-auto lg:flex-col">
          {MENU_ITEMS.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  setFeedback(null);
                }}
                className={`flex shrink-0 cursor-pointer items-center justify-between gap-2 rounded-[12px] px-3.5 py-2.5 text-left text-xs font-bold transition ${
                  isActive
                    ? 'bg-[#1555c7] text-white'
                    : 'text-[#475569] hover:bg-[#edf5ff] hover:text-[#1555c7]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-4 w-4" />
                  {label}
                </span>
                {id === 'prescriptions' && prescriptionQueue.length > 0 && (
                  <span className="rounded-full bg-[#b4232b] px-1.5 py-0.5 text-[10px] text-white">
                    {prescriptionQueue.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Konten Utama Dashboard */}
      <div className="space-y-5 lg:col-span-3">
        {feedback && (
          <NoticeBox
            variant={feedback.type}
            title={feedback.type === 'success' ? 'Berhasil' : 'Perhatian'}
          >
            {feedback.text}
          </NoticeBox>
        )}

        {/* Tab 1: Ringkasan & stok hampir habis */}
        {activeTab === 'overview' && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-[16px] border border-[#a8b7cc] bg-white p-4">
                <p className="text-xs text-[#475569]">Total Produk</p>
                <p className="mt-1 text-2xl font-bold text-[#10213a]">{products.length}</p>
              </div>
              <div className="rounded-[16px] border border-[#f5d87a] bg-[#fffbeb] p-4">
                <p className="text-xs text-[#865100]">Antrean Resep</p>
                <p className="mt-1 text-2xl font-bold text-[#865100]">
                  {prescriptionQueue.length}
                </p>
              </div>
              <div className="rounded-[16px] border border-[#c9ddf7] bg-[#edf5ff] p-4">
                <p className="text-xs text-[#1555c7]">Total Pesanan</p>
                <p className="mt-1 text-2xl font-bold text-[#1555c7]">{orders.length}</p>
              </div>
              <div className="rounded-[16px] border border-[#fecaca] bg-[#fff5f5] p-4">
                <p className="text-xs text-[#b4232b]">Stok Menipis (&lt; 5)</p>
                <p className="mt-1 text-2xl font-bold text-[#b4232b]">
                  {lowStockProducts.length}
                </p>
              </div>
            </div>

            {/* Daftar obat yang stoknya di bawah 5 */}
            <div className="rounded-[18px] border border-[#a8b7cc] bg-white p-5">
              <div className="mb-3 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-[#b4232b]" />
                <h2 className="text-base font-bold text-[#10213a]">
                  Peringatan Stok Menipis (Stok &lt; 5 Unit)
                </h2>
              </div>

              {lowStockProducts.length === 0 ? (
                <p className="text-sm text-[#087a42]">
                  Semua stok obat berada di atas batas minimum aman.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {lowStockProducts.map((p) => (
                    <div
                      key={p.product_id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#fecaca] bg-[#fff5f5] p-3"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#10213a]">{p.name}</p>
                        <p className="text-xs text-[#b4232b]">
                          Sisa stok: <strong>{p.stock} unit</strong> — segera lakukan
                          restock dari supplier
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('products');
                          openEditForm(p);
                        }}
                        className="cursor-pointer rounded-[10px] bg-[#1555c7] px-3 py-1.5 text-xs font-bold text-white"
                      >
                        Update Stok
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Kelola data obat & stok */}
        {activeTab === 'products' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-[#10213a]">
                Manajemen Obat &amp; Stok Fisik
              </h2>
              <button
                type="button"
                onClick={openAddForm}
                className="flex cursor-pointer items-center gap-1.5 rounded-[12px] bg-[#1555c7] px-4 py-2 text-xs font-bold text-white hover:bg-[#1044a3]"
              >
                <Plus className="h-4 w-4" />
                Tambah Obat Baru
              </button>
            </div>

            {editingProduct && (
              <form
                onSubmit={handleSaveProduct}
                className="space-y-3 rounded-[16px] border border-[#1555c7] bg-white p-5 shadow-sm"
              >
                <h3 className="text-sm font-bold text-[#1555c7]">
                  {editingProduct === 'new' ? 'Tambah Obat Baru' : `Edit: ${editingProduct.name}`}
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Nama obat"
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    required
                    className="rounded-[10px] border border-[#a8b7cc] px-3 py-2 text-sm"
                  />
                  <select
                    value={formState.category}
                    onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                    className="rounded-[10px] border border-[#a8b7cc] px-3 py-2 text-sm"
                  >
                    <option value="Obat">Obat</option>
                    <option value="Vitamin">Vitamin</option>
                    <option value="Perawatan">Perawatan</option>
                    <option value="P3K">P3K</option>
                  </select>
                  <input
                    type="number"
                    placeholder="Harga (Rp)"
                    value={formState.price}
                    onChange={(e) => setFormState({ ...formState, price: e.target.value })}
                    required
                    className="rounded-[10px] border border-[#a8b7cc] px-3 py-2 text-sm"
                  />
                  <input
                    type="number"
                    placeholder="Stok fisik (unit)"
                    value={formState.stock}
                    onChange={(e) => setFormState({ ...formState, stock: e.target.value })}
                    required
                    className="rounded-[10px] border border-[#a8b7cc] px-3 py-2 text-sm"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Deskripsi & aturan pakai"
                  value={formState.description}
                  onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                  className="w-full rounded-[10px] border border-[#a8b7cc] px-3 py-2 text-sm"
                />
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#10213a]">
                  <input
                    type="checkbox"
                    checked={formState.is_prescription_required}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        is_prescription_required: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-[#1555c7]"
                  />
                  Wajib Resep Dokter (Obat Keras)
                </label>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="cursor-pointer rounded-[10px] bg-[#1555c7] px-4 py-2 text-xs font-bold text-white"
                  >
                    Simpan
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingProduct(null)}
                    className="cursor-pointer rounded-[10px] border border-[#a8b7cc] px-4 py-2 text-xs font-semibold text-[#475569]"
                  >
                    Batal
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-x-auto rounded-[16px] border border-[#a8b7cc] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#e2eaf2] bg-[#f7faff] text-[#475569]">
                  <tr>
                    <th className="px-4 py-3 font-bold">Nama Obat</th>
                    <th className="px-4 py-3 font-bold">Kategori</th>
                    <th className="px-4 py-3 font-bold">Harga</th>
                    <th className="px-4 py-3 font-bold">Stok</th>
                    <th className="px-4 py-3 font-bold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e2eaf2]">
                  {products.map((p) => {
                    const isLow = p.stock < 5;
                    return (
                      <tr key={p.product_id} className="hover:bg-[#f7faff]">
                        <td className="px-4 py-3">
                          <p className="font-bold text-[#10213a]">{p.name}</p>
                          {p.is_prescription_required && (
                            <span className="text-[10px] font-bold text-[#865100]">
                              Wajib Resep
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-[#475569]">{p.category}</td>
                        <td className="px-4 py-3 font-semibold text-[#1555c7]">
                          {formatRupiah(p.price)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              isLow
                                ? 'bg-[#fff5f5] text-[#b4232b]'
                                : 'bg-[#e6f4ee] text-[#087a42]'
                            }`}
                          >
                            {p.stock} unit {isLow ? '(!)' : ''}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditForm(p)}
                              className="cursor-pointer rounded-lg p-1.5 text-[#1555c7] hover:bg-[#edf5ff]"
                              title="Edit / Update Stok"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteProduct(p.product_id)}
                              className="cursor-pointer rounded-lg p-1.5 text-[#b4232b] hover:bg-[#fff5f5]"
                              title="Hapus"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: Verifikasi resep masuk */}
        {activeTab === 'prescriptions' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#10213a]">
              Antrean Verifikasi Resep Apoteker
            </h2>

            {prescriptionQueue.length === 0 ? (
              <NoticeBox variant="success" title="Antrean Kosong">
                Tidak ada resep yang menunggu verifikasi saat ini.
              </NoticeBox>
            ) : (
              prescriptionQueue.map((order) => (
                <div
                  key={order.order_id}
                  className="space-y-4 rounded-[18px] border border-[#a8b7cc] bg-white p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2eaf2] pb-3">
                    <div>
                      <p className="text-sm font-bold text-[#1555c7]">{order.order_code}</p>
                      <p className="text-xs text-[#475569]">
                        Nama Pasien: <strong>{order.prescription.patient_name}</strong> •{' '}
                        {formatDateTime(order.created_at)}
                      </p>
                    </div>
                    {order.prescription.is_duplicate ? (
                      <span className="rounded-full bg-[#fff5f5] px-3 py-1 text-xs font-bold text-[#b4232b]">
                        ⚠ Terdeteksi Duplikat (FR-10)
                      </span>
                    ) : (
                      <span className="rounded-full bg-[#e6f4ee] px-3 py-1 text-xs font-bold text-[#087a42]">
                        ✓ Unik (SHA-256)
                      </span>
                    )}
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-[12px] border border-[#c9ddf7] bg-[#f7faff] p-3">
                      <img
                        src={order.prescription.image_data_url}
                        alt="Foto resep pasien"
                        className="mx-auto max-h-56 rounded-lg object-contain"
                      />
                      <p className="mt-2 break-all text-[10px] text-[#475569]">
                        Hash: {order.prescription.image_hash}
                      </p>
                    </div>

                    <div className="flex flex-col justify-between space-y-3">
                      <div>
                        <p className="text-xs font-bold text-[#10213a]">
                          Obat Wajib Resep yang Dipesan:
                        </p>
                        <ul className="mt-1 list-disc pl-5 text-xs text-[#475569]">
                          {order.items
                            .filter((i) => i.is_prescription_required)
                            .map((i) => (
                              <li key={i.order_item_id}>
                                {i.product_name} ({i.quantity} unit)
                              </li>
                            ))}
                        </ul>
                      </div>

                      <div className="space-y-2">
                        <div className="relative">
                          {rejectionErrorOrderId === order.order_id && (
                            <div
                              role="alert"
                              className="absolute -top-10 left-0 z-20 rounded-[8px] bg-[#b4232b] px-3 py-1.5 text-[11px] font-semibold text-white shadow-md"
                            >
                              Alasan penolakan wajib diisi.
                              <div className="absolute -bottom-1 left-4 h-2 w-2 rotate-45 bg-[#b4232b]" />
                            </div>
                          )}
                          <input
                            type="text"
                            placeholder="Alasan penolakan (wajib jika ditolak)"
                            value={rejectionReasons[order.order_id] || ''}
                            onChange={(e) => {
                              setRejectionReasons({
                                ...rejectionReasons,
                                [order.order_id]: e.target.value,
                              });
                              if (rejectionErrorOrderId === order.order_id) {
                                setRejectionErrorOrderId(null);
                              }
                            }}
                            className={`w-full rounded-[10px] border px-3 py-2 text-xs outline-none ${
                              rejectionErrorOrderId === order.order_id
                                ? 'border-[#b4232b] bg-[#fff5f5]'
                                : 'border-[#a8b7cc]'
                            }`}
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleVerify(order.order_id, 'approved')}
                            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[12px] bg-[#087a42] py-2.5 text-xs font-bold text-white hover:bg-[#065f33]"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            Setujui Resep
                          </button>
                          <button
                            type="button"
                            onClick={() => handleVerify(order.order_id, 'rejected')}
                            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[12px] bg-[#b4232b] py-2.5 text-xs font-bold text-white hover:bg-[#911b22]"
                          >
                            <XCircle className="h-4 w-4" />
                            Tolak Resep
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 4: Kelola pesanan masuk */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#10213a]">Daftar Pesanan Masuk</h2>

            <div className="space-y-3">
              {orders.map((order) => {
                const meta = ORDER_STATUS_META[order.status] || {
                  label: order.status,
                  badgeClass: 'bg-gray-100 text-gray-700',
                };
                return (
                  <div
                    key={order.order_id}
                    className="flex flex-col justify-between gap-3 rounded-[16px] border border-[#a8b7cc] bg-white p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#1555c7]">
                          {order.order_code}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#475569]">
                        {order.items.map((i) => `${i.product_name} (×${i.quantity})`).join(', ')}
                      </p>
                      <p className="mt-1 text-xs font-bold text-[#10213a]">
                        Total: {formatRupiah(order.total)} • {formatDateTime(order.created_at)}
                      </p>
                    </div>

                    <select
                      value={order.status}
                      onChange={(e) => handleStatusChange(order.order_id, e.target.value)}
                      className="rounded-[10px] border border-[#a8b7cc] bg-[#f7faff] px-3 py-2 text-xs font-semibold text-[#10213a] outline-none focus:border-[#1555c7]"
                    >
                      <option value="waiting_prescription_check">
                        Menunggu Verifikasi Resep
                      </option>
                      <option value="prescription_rejected">Resep Ditolak</option>
                      <option value="waiting_payment">Menunggu Pembayaran</option>
                      <option value="processing">Diproses (Potong Stok)</option>
                      <option value="shipped">Dikirim</option>
                      <option value="completed">Selesai</option>
                      <option value="cancelled">Dibatalkan</option>
                    </select>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
