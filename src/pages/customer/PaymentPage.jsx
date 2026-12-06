import { ArrowLeft, ArrowLeftRight, CheckCircle2, Home, QrCode, Wallet } from 'lucide-react';
import { useState } from 'react';
import NoticeBox from '../../components/NoticeBox';
import { useApotek } from '../../context/ApotekContext';
import { formatRupiah } from '../../utils/format';

// Halaman Pembayaran (pilih metode bayar dan konfirmasi)

const PAYMENT_METHODS = [
  {
    id: 'Transfer bank',
    label: 'Transfer bank',
    desc: 'Virtual account BCA / Mandiri / BNI',
    Icon: ArrowLeftRight,
    instruction: 'Transfer ke Nomor Virtual Account: 8801 2026 0012 8400',
  },
  {
    id: 'QRIS',
    label: 'QRIS',
    desc: 'Pindai kode QR melalui aplikasi bank / e-wallet',
    Icon: QrCode,
    instruction: 'Pindai kode QRIS Apotek Bersama (NMID: ID102026000881)',
  },
  {
    id: 'E-wallet',
    label: 'E-wallet',
    desc: 'GoPay, OVO, Dana, atau ShopeePay',
    Icon: Wallet,
    instruction: 'Selesaikan otorisasi pembayaran pada aplikasi e-wallet Anda.',
  },
  {
    id: 'Bayar di tempat',
    label: 'Bayar di tempat',
    desc: 'Bayar tunai kepada kurir saat pesanan tiba',
    Icon: Home,
    instruction: 'Siapkan uang pas saat kurir mengantarkan pesanan ke alamat Anda.',
  },
];

export default function PaymentPage({ order, onBack, onPaymentSuccess }) {
  const { confirmPayment } = useApotek();
  const [selectedMethod, setSelectedMethod] = useState('Transfer bank');
  const [error, setError] = useState('');
  const [paidSuccess, setPaidSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!order) {
    return (
      <div className="rounded-[16px] border border-[#a8b7cc] bg-white p-6 text-center">
        <p className="text-sm text-[#475569]">Pesanan tidak ditemukan.</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-3 cursor-pointer text-sm font-bold text-[#1555c7]"
        >
          ← Kembali ke pesanan
        </button>
      </div>
    );
  }

  // Belum bisa bayar kalau resep belum disetujui (status harus waiting_payment)
  const canPay = order.status === 'waiting_payment';
  const activeMethodObj = PAYMENT_METHODS.find((m) => m.id === selectedMethod);

  function handleConfirm() {
    if (isSubmitting) return;
    setError('');
    setIsSubmitting(true);
    try {
      const res = confirmPayment(order.order_id, selectedMethod);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setPaidSuccess(true);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (paidSuccess) {
    return (
      <div className="mx-auto max-w-md rounded-[20px] border border-[#a8b7cc] bg-white p-7 text-center shadow-xs">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#e6f4ee] text-[#087a42]">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#10213a]">Pembayaran Dikonfirmasi</h1>
        <p className="mt-1 text-sm text-[#475569]">
          Pesanan <strong>{order.order_code}</strong> kini berstatus{' '}
          <strong className="text-[#087a42]">Diproses</strong> dan stok obat telah
          dipotong otomatis.
        </p>
        <button
          type="button"
          onClick={onPaymentSuccess}
          className="mt-6 w-full cursor-pointer rounded-[16px] bg-[#1555c7] py-3 text-sm font-bold text-white hover:bg-[#1044a3]"
        >
          Lihat status pesanan
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer rounded-full p-1.5 text-[#1555c7] hover:bg-[#edf5ff]"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-[#10213a]">Pembayaran</h1>
          <p className="text-xs text-[#475569]">Pesanan {order.order_code}</p>
        </div>
      </div>

      {!canPay && (
        <NoticeBox variant="danger" title="Pembayaran Belum Diizinkan">
          Pembayaran hanya dapat dilakukan setelah resep disetujui (status Menunggu
          Pembayaran). Status saat ini: <strong>{order.status}</strong>.
        </NoticeBox>
      )}

      {error && (
        <NoticeBox variant="danger" title="Pembayaran Gagal">
          {error}
        </NoticeBox>
      )}

      <div className="space-y-3">
        <h2 className="text-sm font-bold text-[#10213a]">Pilih metode pembayaran</h2>
        {PAYMENT_METHODS.map(({ id, label, desc, Icon }) => {
          const isSelected = selectedMethod === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSelectedMethod(id)}
              className={`flex w-full cursor-pointer items-center gap-3.5 rounded-[16px] border p-4 text-left transition ${
                isSelected
                  ? 'border-[1.5px] border-[#1555c7] bg-white shadow-sm'
                  : 'border-[#a8b7cc] bg-white hover:border-[#1555c7]/60'
              }`}
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#e8f0fd] text-[#1555c7]">
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#10213a]">{label}</p>
                <p className="text-xs text-[#475569]">{desc}</p>
              </div>
              <div
                className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                  isSelected ? 'border-[#1555c7]' : 'border-[#a8b7cc]'
                }`}
              >
                {isSelected && <div className="h-2.5 w-2.5 rounded-full bg-[#1555c7]" />}
              </div>
            </button>
          );
        })}
      </div>

      {activeMethodObj && (
        <NoticeBox variant="info" title={`Instruksi ${activeMethodObj.label}`}>
          {activeMethodObj.instruction}
        </NoticeBox>
      )}

      <NoticeBox variant="success" title="Pembayaran aman">
        Jangan pernah membagikan PIN atau kode OTP kepada siapa pun.
      </NoticeBox>

      <div className="rounded-[16px] border border-[#a8b7cc] bg-white p-5">
        <div className="flex items-center justify-between text-base">
          <span className="font-medium text-[#475569]">Total tagihan</span>
          <span className="text-xl font-bold text-[#1555c7]">
            {formatRupiah(order.total)}
          </span>
        </div>
        <button
          type="button"
          disabled={!canPay}
          onClick={handleConfirm}
          className="mt-4 w-full cursor-pointer rounded-[26px] bg-[#1555c7] py-3.5 text-sm font-bold text-white transition hover:bg-[#1044a3] disabled:cursor-not-allowed disabled:bg-[#d1d6de] disabled:text-[#636b75]"
        >
          Konfirmasi Pembayaran
        </button>
      </div>
    </div>
  );
}
