import { ArrowLeft, ChevronRight, Search } from 'lucide-react';
import { useState } from 'react';
import NoticeBox from '../../components/NoticeBox';
import { useApotek } from '../../context/ApotekContext';
import { formatDateTime, formatRupiah, ORDER_STATUS_META } from '../../utils/format';

// Halaman Daftar Riwayat, Detail, dan Pelacakan Pesanan

export default function OrdersPage({ onOpenPayment, onBrowseCatalog }) {
  const { currentUser, orders } = useApotek();
  const [searchCode, setSearchCode] = useState('');
  const [statusTab, setStatusTab] = useState('all'); // 'all' | 'active' | 'done'
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  const userOrders = orders.filter(
    (o) => !currentUser || currentUser.role === 'admin' || o.user_id === currentUser.user_id
  );

  const filteredOrders = userOrders.filter((o) => {
    const matchCode =
      !searchCode.trim() ||
      o.order_code.toLowerCase().includes(searchCode.trim().toLowerCase());

    const isDone = o.status === 'completed' || o.status === 'cancelled';
    const matchTab =
      statusTab === 'all' ||
      (statusTab === 'active' && !isDone) ||
      (statusTab === 'done' && isDone);

    return matchCode && matchTab;
  });

  const activeOrder = orders.find((o) => o.order_id === selectedOrderId);

  // Tampilan detail & lacak pesanan yang dipilih
  if (activeOrder) {
    const meta = ORDER_STATUS_META[activeOrder.status] || {
      label: activeOrder.status,
      badgeClass: 'bg-gray-100 text-gray-700',
    };

    const steps = [
      { label: 'Pesanan dibuat', done: true },
      {
        label: 'Verifikasi resep',
        done:
          !activeOrder.prescription ||
          activeOrder.prescription.status === 'approved',
      },
      {
        label: 'Pembayaran dikonfirmasi',
        done: ['processing', 'shipped', 'completed'].includes(activeOrder.status),
      },
      {
        label: 'Disiapkan & dikirim apotek',
        done: ['shipped', 'completed'].includes(activeOrder.status),
      },
      { label: 'Pesanan diterima', done: activeOrder.status === 'completed' },
    ];

    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <button
          type="button"
          onClick={() => setSelectedOrderId(null)}
          className="flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-[#1555c7] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke daftar pesanan
        </button>

        <div className="rounded-[18px] border border-[#a8b7cc] bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2eaf2] pb-4">
            <div>
              <h1 className="text-xl font-bold text-[#1555c7]">{activeOrder.order_code}</h1>
              <p className="text-xs text-[#475569]">
                Dibuat pada {formatDateTime(activeOrder.created_at)}
              </p>
            </div>
            <span
              className={`rounded-full border px-3 py-1 text-xs font-bold ${meta.badgeClass}`}
            >
              {meta.label}
            </span>
          </div>

          {activeOrder.status === 'prescription_rejected' && activeOrder.prescription && (
            <div className="mt-4 space-y-2.5">
              <NoticeBox variant="danger" title="Resep Ditolak oleh Apoteker">
                Alasan:{' '}
                {activeOrder.prescription.rejection_reason ||
                  'Resep tidak terbaca/tidak sah.'}
              </NoticeBox>
              <button
                type="button"
                onClick={onBrowseCatalog}
                className="cursor-pointer rounded-[12px] bg-[#1555c7] px-4 py-2 text-xs font-bold text-white hover:bg-[#1044a3]"
              >
                Pesan Ulang &amp; Unggah Resep Baru
              </button>
            </div>
          )}

          {activeOrder.prescription && (
            <div className="mt-4 flex items-center gap-3 rounded-[14px] border border-[#c9ddf7] bg-[#f7faff] p-3">
              <img
                src={activeOrder.prescription.image_data_url}
                alt="Foto resep terlampir"
                className="h-16 w-20 shrink-0 rounded-lg border border-[#c9ddf7] bg-white object-contain p-1"
              />
              <div className="min-w-0 flex-1 text-xs">
                <p className="font-bold text-[#10213a]">
                  Resep Dokter • Pasien: {activeOrder.prescription.patient_name}
                </p>
                <p className="truncate text-[#475569]">
                  File: {activeOrder.prescription.file_name}
                </p>
              </div>
            </div>
          )}

          {activeOrder.status === 'waiting_payment' && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#c9ddf7] bg-[#e5f2ff] p-4">
              <p className="text-xs font-semibold text-[#10213a]">
                Pesanan Anda siap dibayar. Selesaikan pembayaran agar apotek dapat memprosesnya.
              </p>
              <button
                type="button"
                onClick={() => onOpenPayment(activeOrder)}
                className="cursor-pointer rounded-[12px] bg-[#1555c7] px-4 py-2 text-xs font-bold text-white hover:bg-[#1044a3]"
              >
                Bayar sekarang
              </button>
            </div>
          )}

          {/* Pelacakan Progres (Figma 4.2) */}
          <div className="mt-5">
            <h2 className="mb-3 text-sm font-bold text-[#10213a]">Lacak pesanan</h2>
            <div className="space-y-2.5">
              {steps.map((step, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <div
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      step.done
                        ? 'bg-[#1555c7] text-white'
                        : 'border border-[#a8b7cc] bg-[#f7faff] text-[#475569]'
                    }`}
                  >
                    {idx + 1}
                  </div>
                  <span
                    className={`text-sm ${
                      step.done ? 'font-semibold text-[#10213a]' : 'text-[#475569]'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Daftar Item */}
          <div className="mt-5 border-t border-[#e2eaf2] pt-4">
            <h2 className="mb-2.5 text-sm font-bold text-[#10213a]">Item yang dibeli</h2>
            <div className="space-y-2">
              {activeOrder.items.map((item) => (
                <div
                  key={item.order_item_id}
                  className="flex items-center justify-between text-sm"
                >
                  <span className="text-[#10213a]">
                    {item.product_name} × {item.quantity}
                  </span>
                  <span className="font-semibold text-[#10213a]">
                    {formatRupiah(item.quantity * item.unit_price)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-3 space-y-1 border-t border-[#e2eaf2] pt-3 text-sm">
              <div className="flex justify-between text-[#475569]">
                <span>Ongkos kirim</span>
                <span>{formatRupiah(activeOrder.shipping_fee)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#1555c7]">
                <span>Total pembayaran</span>
                <span>{formatRupiah(activeOrder.total)}</span>
              </div>
            </div>
          </div>

          <div className="mt-4 border-t border-[#e2eaf2] pt-3 text-xs text-[#475569]">
            <strong>Alamat pengiriman:</strong> {activeOrder.shipping_address}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-[#1555c7]">Pesanan saya</h1>

      {/* Pencarian & Tab Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
          <input
            type="text"
            value={searchCode}
            onChange={(e) => setSearchCode(e.target.value)}
            placeholder="Cari nomor pesanan (AB-2026-...)"
            className="w-full rounded-[12px] border border-[#a8b7cc] bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#1555c7]"
          />
        </div>

        <div className="flex gap-2">
          {[
            { id: 'all', label: 'Semua' },
            { id: 'active', label: 'Diproses' },
            { id: 'done', label: 'Selesai' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusTab(tab.id)}
              className={`cursor-pointer rounded-[14px] border px-4 py-1.5 text-xs font-bold transition ${
                statusTab === tab.id
                  ? 'border-[#c9ddf7] bg-[#e5f2ff] text-[#1555c7]'
                  : 'border-[#a8b7cc] bg-white text-[#475569]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Daftar Pesanan */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-[16px] border border-[#a8b7cc] bg-white p-8 text-center">
          <p className="text-sm font-semibold text-[#10213a]">Belum ada riwayat pesanan</p>
          <p className="mt-1 text-xs text-[#475569]">
            Mulai belanja obat bebas atau tebus resep dokter Anda sekarang.
          </p>
          <button
            type="button"
            onClick={onBrowseCatalog}
            className="mt-4 cursor-pointer rounded-[12px] bg-[#1555c7] px-5 py-2.5 text-xs font-bold text-white"
          >
            Buka Katalog Obat
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const meta = ORDER_STATUS_META[order.status] || {
              label: order.status,
              badgeClass: 'bg-gray-100 text-gray-700',
            };
            return (
              <div
                key={order.order_id}
                onClick={() => setSelectedOrderId(order.order_id)}
                className="flex cursor-pointer items-center gap-3.5 rounded-[14px] border border-[#a8b7cc] bg-white p-4 transition hover:border-[#1555c7]"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] bg-[#ebf5ff] text-xl font-bold text-[#1555c7]">
                  ✚
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#1555c7]">
                      {order.order_code}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#475569]">
                    {formatDateTime(order.created_at)} • {order.items.length} item
                  </p>
                  <p className="mt-1 text-xs font-bold text-[#10213a]">
                    {formatRupiah(order.total)}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#475569]" />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
