import {
  ArrowLeft,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FlaskConical,
  Home,
  QrCode,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import NoticeBox from '../../components/NoticeBox';
import { useApotek } from '../../context/ApotekContext';
import { formatRupiah } from '../../utils/format';

// Halaman Pembayaran (Midtrans Sandbox Demo + Bayar di Tempat)

const BANK_OPTIONS = [
  { id: 'BCA', name: 'BCA Virtual Account', prefix: '8801', logo: '/images/payments/bca.svg' },
  { id: 'Mandiri', name: 'Mandiri Bill Payment', prefix: '8902', logo: '/images/payments/mandiri.svg' },
  { id: 'BNI', name: 'BNI Virtual Account', prefix: '8808', logo: '/images/payments/bni.svg' },
  { id: 'BRI', name: 'BRI BRIVA', prefix: '8810', logo: '/images/payments/bri.svg' },
];

const EWALLET_OPTIONS = [
  { id: 'GoPay', desc: 'Scan QR atau bayar via Gojek', logo: '/images/payments/gopay.svg' },
  { id: 'OVO', desc: 'Push notifikasi ke aplikasi OVO', logo: '/images/payments/ovo.svg' },
  { id: 'DANA', desc: 'Otorisasi PIN di aplikasi DANA', logo: '/images/payments/dana.svg' },
  { id: 'ShopeePay', desc: 'Scan QR atau bayar via Shopee', logo: '/images/payments/shopeepay.svg' },
];

function BankLogo({ bankId }) {
  const bank = BANK_OPTIONS.find((b) => b.id === bankId);
  if (!bank) return null;
  return (
    <img
      src={bank.logo}
      alt={`Logo ${bank.id}`}
      className="h-6 w-14 shrink-0 object-contain"
    />
  );
}

function EwalletLogo({ walletId }) {
  const wallet = EWALLET_OPTIONS.find((w) => w.id === walletId);
  if (!wallet) return null;
  return (
    <img
      src={wallet.logo}
      alt={`Logo ${wallet.id}`}
      className="h-6 w-16 shrink-0 object-contain"
    />
  );
}

// Generator pola QR deterministik (tampilan QRIS realistis dari order_id)
function QrisMatrixSvg({ seedText }) {
  const size = 21;
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const isFinder = (r, c) =>
    (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);

  const cells = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (isFinder(r, c)) {
        const lr = r >= size - 7 ? r - (size - 7) : r;
        const lc = c >= size - 7 ? c - (size - 7) : c;
        const filled =
          lr === 0 ||
          lr === 6 ||
          lc === 0 ||
          lc === 6 ||
          (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4);
        if (filled) cells.push(`${r}-${c}`);
      } else {
        const bit = ((hash >>> ((r * size + c) % 24)) ^ (r * 7 + c * 13)) & 1;
        if (bit === 1) cells.push(`${r}-${c}`);
      }
    }
  }

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="h-44 w-44 rounded-lg bg-white p-2 shadow-xs">
      {cells.map((key) => {
        const [r, c] = key.split('-').map(Number);
        return <rect key={key} x={c} y={r} width="1" height="1" fill="#10213a" />;
      })}
    </svg>
  );
}

const PAYMENT_METHODS = [
  {
    id: 'Transfer bank',
    label: 'Transfer bank',
    desc: 'Virtual account BCA / Mandiri / BNI',
    Icon: ArrowLeftRight,
    usesMidtrans: true,
    midtransChannel: 'bca_va',
    instruction: 'Transfer ke Nomor Virtual Account: 8801 2026 0012 8400',
  },
  {
    id: 'QRIS',
    label: 'QRIS',
    desc: 'Pindai kode QR melalui aplikasi bank / e-wallet',
    Icon: QrCode,
    usesMidtrans: true,
    midtransChannel: 'qris',
    instruction: 'Pindai kode QRIS Apotek Bersama (NMID: ID102026000881)',
  },
  {
    id: 'E-wallet',
    label: 'E-wallet',
    desc: 'GoPay, OVO, Dana, atau ShopeePay',
    Icon: Wallet,
    usesMidtrans: true,
    midtransChannel: 'gopay',
    instruction: 'Selesaikan otorisasi pembayaran pada aplikasi e-wallet Anda.',
  },
  {
    id: 'Bayar di tempat',
    label: 'Bayar di tempat',
    desc: 'Bayar tunai kepada kurir saat pesanan tiba',
    Icon: Home,
    usesMidtrans: false,
    midtransChannel: null,
    instruction: 'Siapkan uang pas saat kurir mengantarkan pesanan ke alamat Anda.',
  },
];

// Muat script Midtrans Snap KHUSUS Sandbox (bukan URL produksi)
function loadMidtransSandboxSnap(clientKey) {
  return new Promise((resolve, reject) => {
    if (window.snap) {
      resolve(window.snap);
      return;
    }
    const existing = document.getElementById('midtrans-sandbox-snap');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.snap));
      existing.addEventListener('error', () => reject(new Error('Gagal memuat Midtrans Snap Sandbox.')));
      return;
    }
    const script = document.createElement('script');
    script.id = 'midtrans-sandbox-snap';
    script.src = 'https://app.sandbox.midtrans.com/snap/snap.js';
    script.setAttribute('data-client-key', clientKey);
    script.onload = () => resolve(window.snap);
    script.onerror = () => reject(new Error('Gagal memuat Midtrans Snap Sandbox.'));
    document.body.appendChild(script);
  });
}

export default function PaymentPage({ order, onBack, onPaymentSuccess }) {
  const { confirmPayment, createMidtransSandboxToken } = useApotek();
  const [selectedMethod, setSelectedMethod] = useState('Transfer bank');
  const [error, setError] = useState('');
  const [paidSuccess, setPaidSuccess] = useState(false);
  const [paidRef, setPaidRef] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sandboxModal, setSandboxModal] = useState(null);
  const [selectedBank, setSelectedBank] = useState('');
  const [selectedWallet, setSelectedWallet] = useState('');
  const [copiedVa, setCopiedVa] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);

  useEffect(() => {
    if (!sandboxModal) return undefined;
    setSecondsLeft(15 * 60);
    setSelectedBank('');
    setSelectedWallet('');
    setCopiedVa(false);
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [sandboxModal]);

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

  async function finalizeOrderPayment(methodLabel, reference) {
    const res = await confirmPayment(order.order_id, methodLabel, reference);
    if (!res.ok) {
      setError(res.message);
      return false;
    }
    setPaidRef(reference || '');
    setPaidSuccess(true);
    return true;
  }

  async function handleConfirm() {
    if (isSubmitting) return;
    setError('');
    setIsSubmitting(true);

    try {
      if (!activeMethodObj?.usesMidtrans) {
        await finalizeOrderPayment(selectedMethod, `COD-${Date.now().toString().slice(-6)}`);
        return;
      }

      const tokenRes = await createMidtransSandboxToken(
        order.order_id,
        activeMethodObj.midtransChannel
      );
      if (!tokenRes.ok) {
        setError(tokenRes.message || 'Gagal memulai sesi pembayaran.');
        return;
      }

      // Kalau .env punya kunci Midtrans Sandbox (SB-Mid-...), buka Snap Sandbox
      if (tokenRes.mode === 'sandbox_snap' && tokenRes.client_key && tokenRes.token) {
        try {
          const snap = await loadMidtransSandboxSnap(tokenRes.client_key);
          snap.pay(tokenRes.token, {
            onSuccess: (result) => {
              const ref = result?.transaction_id || tokenRes.midtrans_order_id;
              finalizeOrderPayment(selectedMethod, ref);
            },
            onPending: () => {
              setError('Pembayaran masih menunggu penyelesaian. Silakan selesaikan pembayaran Anda.');
            },
            onError: () => {
              setError('Pembayaran gagal diproses. Silakan coba lagi.');
            },
            onClose: () => {
              setError('Jendela pembayaran ditutup sebelum transaksi selesai.');
            },
          });
          return;
        } catch (snapErr) {
          setError(snapErr.message);
          return;
        }
      }

      // Mode Snap bawaan (aman untuk demo tanpa uang asli)
      setSandboxModal(tokenRes);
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
        {paidRef && (
          <p className="mt-2 rounded-lg bg-[#f4f6fa] px-3 py-1.5 text-xs font-mono text-[#475569]">
            No. Referensi: {paidRef}
          </p>
        )}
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
      <div className="flex items-center justify-between gap-2">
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
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f59e0b]/40 bg-[#fef3c7] px-3 py-1 text-xs font-bold text-[#92400e]">
          <FlaskConical className="h-3.5 w-3.5" />
          Midtrans Sandbox (Demo)
        </span>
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
          disabled={!canPay || isSubmitting}
          onClick={handleConfirm}
          className="mt-4 w-full cursor-pointer rounded-[26px] bg-[#1555c7] py-3.5 text-sm font-bold text-white transition hover:bg-[#1044a3] disabled:cursor-not-allowed disabled:bg-[#d1d6de] disabled:text-[#636b75]"
        >
          {isSubmitting ? 'Memproses pembayaran...' : 'Konfirmasi Pembayaran'}
        </button>
      </div>

      {/* Modal pembayaran Midtrans Snap */}
      {sandboxModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10213a]/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-[20px] border border-[#a8b7cc] bg-white shadow-xl">
            <div className="flex items-center justify-between bg-[#0f2942] px-5 py-4 text-white">
              <div>
                <span className="text-base font-extrabold tracking-tight">Apotek Bersama</span>
                <p className="mt-0.5 text-xs text-white/75">
                  Order ID • {sandboxModal.midtrans_order_id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSandboxModal(null)}
                className="cursor-pointer rounded-full p-1 text-white/70 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="flex items-center justify-between rounded-[14px] bg-[#f4f6fa] p-4">
                <div>
                  <p className="text-xs text-[#475569]">Total Pembayaran</p>
                  <p className="text-2xl font-extrabold text-[#1555c7]">
                    {formatRupiah(sandboxModal.gross_amount)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 rounded-full bg-[#e8f0fd] px-3 py-1 text-xs font-bold text-[#1555c7]">
                  <Clock className="h-3.5 w-3.5" />
                  <span>
                    {String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:
                    {String(secondsLeft % 60).padStart(2, '0')}
                  </span>
                </div>
              </div>

              {/* Tampilan spesifik sesuai metode: Bank VA / QRIS / E-wallet */}
              {selectedMethod === 'Transfer bank' && (() => {
                const bankObj = BANK_OPTIONS.find((b) => b.id === selectedBank);
                const vaNumber = bankObj
                  ? `${bankObj.prefix} 2026 ${String(order.order_id).padStart(4, '0')} 8400`
                  : '';

                if (!bankObj) {
                  return (
                    <div className="space-y-2.5 rounded-[14px] border border-[#c9ddf7] bg-[#f8fbff] p-4">
                      <p className="text-xs font-bold text-[#10213a]">
                        Pilih bank untuk menampilkan Nomor Virtual Account
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {BANK_OPTIONS.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => {
                              setSelectedBank(b.id);
                              setCopiedVa(false);
                            }}
                            className="flex cursor-pointer items-center gap-2.5 rounded-[12px] border border-[#c9ddf7] bg-white p-2.5 text-left transition hover:border-[#1555c7] hover:shadow-xs"
                          >
                            <BankLogo bankId={b.id} />
                            <span className="text-xs font-bold text-[#10213a]">{b.id}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="space-y-3 rounded-[14px] border border-[#c9ddf7] bg-[#f8fbff] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <BankLogo bankId={bankObj.id} />
                        <span className="text-xs font-bold text-[#10213a]">{bankObj.name}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBank('');
                          setCopiedVa(false);
                        }}
                        className="cursor-pointer text-xs font-bold text-[#1555c7] hover:underline"
                      >
                        Ganti bank
                      </button>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-[#475569]">Nomor Virtual Account</p>
                      <div className="mt-1 flex items-center justify-between gap-2 rounded-lg border border-[#c9ddf7] bg-white px-3 py-2">
                        <span className="font-mono text-sm font-bold tracking-wider text-[#10213a]">
                          {vaNumber}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(vaNumber.replace(/\s+/g, ''));
                            setCopiedVa(true);
                            setTimeout(() => setCopiedVa(false), 1800);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#edf5ff] px-2 py-1 text-[11px] font-bold text-[#1555c7] hover:bg-[#dcebff]"
                        >
                          {copiedVa ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                          {copiedVa ? 'Tersalin' : 'Salin'}
                        </button>
                      </div>
                    </div>
                    <p className="text-[11px] text-[#475569]">
                      Transfer melalui ATM, mobile banking, atau internet banking {bankObj.id} sesuai nominal tagihan.
                    </p>
                  </div>
                );
              })()}

              {selectedMethod === 'QRIS' && (
                <div className="flex flex-col items-center rounded-[14px] border border-[#c9ddf7] bg-[#f8fbff] p-4 text-center">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="rounded bg-[#10213a] px-2 py-0.5 text-[11px] font-extrabold tracking-wider text-white">
                      QRIS
                    </span>
                    <span className="text-xs font-semibold text-[#475569]">
                      NMID: ID102026000881
                    </span>
                  </div>
                  <QrisMatrixSvg seedText={sandboxModal.midtrans_order_id} />
                  <p className="mt-2.5 text-xs font-semibold text-[#10213a]">
                    Apotek Bersama
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#475569]">
                    Pindai kode QR menggunakan GoPay, OVO, DANA, ShopeePay, BCA Mobile, atau Livin&apos;.
                  </p>
                </div>
              )}

              {selectedMethod === 'E-wallet' && (() => {
                const walletObj = EWALLET_OPTIONS.find((w) => w.id === selectedWallet);
                if (!walletObj) {
                  return (
                    <div className="space-y-2.5 rounded-[14px] border border-[#c9ddf7] bg-[#f8fbff] p-4">
                      <p className="text-xs font-bold text-[#10213a]">
                        Pilih e-wallet untuk melanjutkan pembayaran
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {EWALLET_OPTIONS.map((w) => (
                          <button
                            key={w.id}
                            type="button"
                            onClick={() => setSelectedWallet(w.id)}
                            className="flex cursor-pointer items-center gap-2.5 rounded-[12px] border border-[#c9ddf7] bg-white p-2.5 text-left transition hover:border-[#1555c7] hover:shadow-xs"
                          >
                            <EwalletLogo walletId={w.id} />
                            <span className="text-xs font-bold text-[#10213a]">{w.id}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="space-y-3 rounded-[14px] border border-[#c9ddf7] bg-[#f8fbff] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <EwalletLogo walletId={walletObj.id} />
                        <span className="text-xs font-bold text-[#10213a]">{walletObj.id}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedWallet('')}
                        className="cursor-pointer text-xs font-bold text-[#1555c7] hover:underline"
                      >
                        Ganti e-wallet
                      </button>
                    </div>
                    <div className="flex flex-col items-center rounded-lg border border-[#c9ddf7] bg-white p-3.5 text-center">
                      <QrisMatrixSvg seedText={`${sandboxModal.midtrans_order_id}-${walletObj.id}`} />
                      <div className="mt-2.5 flex items-center gap-1.5 text-xs font-bold text-[#10213a]">
                        <Smartphone className="h-3.5 w-3.5 text-[#1555c7]" />
                        <span>Otorisasi {walletObj.id}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#475569]">{walletObj.desc}</p>
                    </div>
                  </div>
                );
              })()}

              <div className="flex items-center gap-2 text-xs text-[#475569]">
                <ShieldCheck className="h-4 w-4 text-[#087a42]" />
                <span>Transaksi terenkripsi dan diverifikasi otomatis.</span>
              </div>

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  disabled={
                    (selectedMethod === 'Transfer bank' && !selectedBank) ||
                    (selectedMethod === 'E-wallet' && !selectedWallet)
                  }
                  onClick={() => {
                    const ref = sandboxModal.midtrans_order_id;
                    const detailMethod =
                      selectedMethod === 'Transfer bank'
                        ? `Transfer bank (${selectedBank} VA)`
                        : selectedMethod === 'E-wallet'
                          ? `E-wallet (${selectedWallet})`
                          : selectedMethod;
                    setSandboxModal(null);
                    finalizeOrderPayment(detailMethod, ref);
                  }}
                  className="w-full cursor-pointer rounded-[14px] bg-[#1555c7] py-3 text-sm font-bold text-white transition hover:bg-[#1044a3] disabled:cursor-not-allowed disabled:bg-[#d1d6de] disabled:text-[#636b75]"
                >
                  {selectedMethod === 'E-wallet'
                    ? selectedWallet
                      ? `Bayar dengan ${selectedWallet}`
                      : 'Pilih E-wallet Terlebih Dahulu'
                    : selectedMethod === 'Transfer bank' && !selectedBank
                      ? 'Pilih Bank Terlebih Dahulu'
                      : 'Cek Status & Konfirmasi Pembayaran'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSandboxModal(null);
                    setError('Pembayaran dibatalkan sebelum selesai.');
                  }}
                  className="w-full cursor-pointer rounded-[14px] border border-[#a8b7cc] bg-white py-2.5 text-sm font-semibold text-[#475569] hover:bg-[#f4f6fa]"
                >
                  Batalkan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
