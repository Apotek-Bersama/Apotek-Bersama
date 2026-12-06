import { ArrowLeft, CheckCircle2, FileUp, MapPin, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import NoticeBox from '../../components/NoticeBox';
import { useApotek } from '../../context/ApotekContext';
import { formatRupiah } from '../../utils/format';
import { computeFileSha256, readFileAsDataUrl } from '../../utils/prescriptionHash';

// Halaman Checkout (isi alamat, upload foto resep kalau ada obat keras, dan cek duplikat)

export default function CheckoutPage({ onBack, onOrderCreated, onRequireLogin }) {
  const {
    currentUser,
    products,
    addresses,
    cartItems,
    orders,
    checkDuplicatePrescription,
    createOrder,
  } = useApotek();

  const userAddresses = addresses.filter((a) => a.user_id === currentUser?.user_id);
  const primaryAddr = userAddresses.find((a) => a.is_primary) || userAddresses[0];
  const formatAddr = (a) =>
    `${a.label} - ${a.recipient_name} - ${a.street}, ${a.city}, ${a.province} (${a.phone})`;

  const [selectedAddressId, setSelectedAddressId] = useState(
    primaryAddr?.address_id || 'manual'
  );
  const [showAddressPicker, setShowAddressPicker] = useState(false);
  const [shippingAddress, setShippingAddress] = useState(
    primaryAddr ? formatAddr(primaryAddr) : ''
  );

  // State khusus Obat Wajib Resep
  const [patientName, setPatientName] = useState(currentUser?.name || '');
  const [fileName, setFileName] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [imageHash, setImageHash] = useState('');
  const [isDuplicateWarning, setIsDuplicateWarning] = useState(false);

  const [error, setError] = useState('');
  const [createdOrder, setCreatedOrder] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedItems = cartItems
    .filter((i) => i.is_selected)
    .map((i) => ({
      ...i,
      product: products.find((p) => p.product_id === i.product_id),
    }))
    .filter((i) => i.product);

  const rxProductIds = selectedItems
    .filter((i) => i.product.is_prescription_required)
    .map((i) => i.product.product_id);
  const hasPrescriptionItem = rxProductIds.length > 0;
  const subtotal = selectedItems.reduce(
    (sum, i) => sum + i.quantity * i.product.price,
    0
  );
  const shippingFee = 10000;
  const total = subtotal + shippingFee;

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');

    const validTypes = ['image/jpeg', 'image/png'];
    if (!validTypes.includes(file.type)) {
      setError('Format foto resep harus JPG atau PNG.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Ukuran foto resep maksimal 5 MB.');
      return;
    }

    try {
      const [hash, dataUrl] = await Promise.all([
        computeFileSha256(file),
        readFileAsDataUrl(file),
      ]);
      setFileName(file.name);
      setImageHash(hash);
      setImageDataUrl(dataUrl);
      setIsDuplicateWarning(
        checkDuplicatePrescription(hash, patientName, rxProductIds)
      );
    } catch {
      setError('Gagal memproses file foto resep.');
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (isSubmitting) return;
    setError('');

    if (!currentUser) {
      onRequireLogin();
      return;
    }

    setIsSubmitting(true);
    try {
      const res = createOrder({
        shippingAddress,
        prescriptionData: hasPrescriptionItem
          ? {
              patient_name: patientName,
              file_name: fileName,
              image_data_url: imageDataUrl,
              image_hash: imageHash,
            }
          : null,
      });

      if (!res.ok) {
        setError(res.message);
        return;
      }

      setCreatedOrder(res.order);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!currentUser) {
    return (
      <div className="mx-auto max-w-md rounded-[20px] border border-[#a8b7cc] bg-white p-7 text-center shadow-xs">
        <NoticeBox variant="warning" title="Akun Diperlukan">
          Anda harus masuk atau membuat akun terlebih dahulu sebelum membuat pesanan.
        </NoticeBox>
        <button
          type="button"
          onClick={onRequireLogin}
          className="mt-5 w-full cursor-pointer rounded-[14px] bg-[#1555c7] py-3 text-sm font-bold text-white hover:bg-[#1044a3]"
        >
          Masuk / Daftar Akun
        </button>
      </div>
    );
  }

  // Tampilan setelah pesanan berhasil dibuat
  if (createdOrder) {
    // Gunakan order terbaru dari state kalau sudah tersinkron dengan MySQL
    const liveCreatedOrder =
      orders.find((o) => o.order_id === createdOrder.order_id) ||
      orders[0] ||
      createdOrder;
    const isWaitingRx = liveCreatedOrder.status === 'waiting_prescription_check';
    return (
      <div className="mx-auto max-w-lg rounded-[20px] border border-[#a8b7cc] bg-white p-6 text-center shadow-xs md:p-8">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#e6f4ee] text-[#087a42]">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-[#10213a]">Pesanan berhasil dibuat</h1>
        <p className="mt-1 text-sm text-[#475569]">
          Nomor Pesanan:{' '}
          <strong className="text-[#1555c7]">{liveCreatedOrder.order_code}</strong>
        </p>

        <div className="mt-5 text-left">
          {isWaitingRx ? (
            <NoticeBox variant="warning" title="Menunggu Verifikasi Resep">
              Pesanan Anda mengandung obat wajib resep. Apoteker akan memeriksa keaslian
              resep sebelum Anda dapat melanjutkan ke pembayaran.
            </NoticeBox>
          ) : (
            <NoticeBox variant="info" title="Menunggu Pembayaran">
              Pesanan obat bebas (OTC) Anda siap dibayar agar dapat segera diproses apotek.
            </NoticeBox>
          )}
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          {!isWaitingRx && (
            <button
              type="button"
              onClick={() => onOrderCreated(liveCreatedOrder, 'pay')}
              className="flex-1 cursor-pointer rounded-[14px] bg-[#1555c7] py-3 text-sm font-bold text-white hover:bg-[#1044a3]"
            >
              Bayar sekarang
            </button>
          )}
          <button
            type="button"
            onClick={() => onOrderCreated(liveCreatedOrder, 'orders')}
            className="flex-1 cursor-pointer rounded-[14px] border border-[#1555c7] bg-white py-3 text-sm font-bold text-[#1555c7] hover:bg-[#edf5ff]"
          >
            Lihat detail pesanan
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer rounded-full p-1.5 text-[#1555c7] hover:bg-[#edf5ff]"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-2xl font-bold text-[#1555c7]">Checkout</h1>
      </div>

      {error && (
        <NoticeBox variant="danger" title="Checkout Gagal">
          {error}
        </NoticeBox>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Kolom Kiri: Alamat + Ringkasan Item + Form Resep */}
        <div className="space-y-5 lg:col-span-2">
          {/* Alamat Pengiriman (pakai alamat tersimpan dari Profil, atau tulis manual) */}
          <section className="rounded-[16px] border border-[#a8b7cc] bg-white p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#1555c7]" />
                <h2 className="text-base font-bold text-[#1555c7]">Alamat pengiriman</h2>
              </div>
              {userAddresses.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAddressPicker((v) => !v)}
                  className="cursor-pointer text-xs font-semibold text-[#1555c7] hover:underline"
                >
                  {showAddressPicker ? 'Tutup' : 'Ubah'}
                </button>
              )}
            </div>

            {userAddresses.length > 0 && selectedAddressId !== 'manual' && !showAddressPicker ? (
              (() => {
                const chosen =
                  userAddresses.find((a) => a.address_id === selectedAddressId) ||
                  primaryAddr;
                return (
                  <div className="rounded-[12px] border border-[#c9ddf7] bg-[#f7faff] p-3.5">
                    <p className="text-xs font-bold text-[#1555c7]">
                      {chosen.label} • {chosen.recipient_name}
                    </p>
                    <p className="mt-1 text-xs text-[#475569]">
                      {chosen.street}, {chosen.city}, {chosen.province} {chosen.postal_code}
                    </p>
                    <p className="mt-0.5 text-xs text-[#475569]">{chosen.phone}</p>
                  </div>
                );
              })()
            ) : null}

            {showAddressPicker && userAddresses.length > 0 && (
              <div className="mb-3 space-y-2">
                {userAddresses.map((addr) => {
                  const isPicked = selectedAddressId === addr.address_id;
                  return (
                    <button
                      key={addr.address_id}
                      type="button"
                      onClick={() => {
                        setSelectedAddressId(addr.address_id);
                        setShippingAddress(formatAddr(addr));
                        setShowAddressPicker(false);
                      }}
                      className={`w-full cursor-pointer rounded-[12px] border p-3 text-left transition ${
                        isPicked
                          ? 'border-[#1555c7] bg-[#edf5ff]'
                          : 'border-[#a8b7cc] bg-white hover:border-[#1555c7]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#10213a]">
                          {addr.label} • {addr.recipient_name}
                        </span>
                        {addr.is_primary && (
                          <span className="rounded-full bg-[#e6f4ee] px-2 py-0.5 text-[10px] font-bold text-[#087a42]">
                            Utama
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#475569]">
                        {addr.street}, {addr.city}, {addr.province}
                      </p>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAddressId('manual');
                    setShippingAddress('');
                    setShowAddressPicker(false);
                  }}
                  className="w-full cursor-pointer rounded-[12px] border border-dashed border-[#1555c7] p-2.5 text-xs font-semibold text-[#1555c7] hover:bg-[#edf5ff]"
                >
                  + Tulis alamat lain secara manual
                </button>
              </div>
            )}

            {(userAddresses.length === 0 || selectedAddressId === 'manual') && (
              <textarea
                rows={3}
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="Masukkan nama penerima, jalan, kota, provinsi, dan nomor HP..."
                required
                className="w-full rounded-[12px] border border-[#a8b7cc] bg-[#f7faff] p-3 text-sm text-[#10213a] outline-none focus:border-[#1555c7] focus:bg-white"
              />
            )}
          </section>

          {/* Ringkasan Item */}
          <section className="rounded-[16px] border border-[#a8b7cc] bg-white p-5">
            <h2 className="mb-3 text-base font-bold text-[#1555c7]">Ringkasan pesanan</h2>
            <div className="space-y-2.5">
              {selectedItems.map(({ cart_item_id, quantity, product }) => (
                <div
                  key={cart_item_id}
                  className="flex items-center justify-between rounded-[12px] border border-[#e2eaf2] p-3"
                >
                  <div>
                    <p className="text-sm font-bold text-[#10213a]">{product.name}</p>
                    <p className="text-xs text-[#475569]">
                      {quantity} × {formatRupiah(product.price)}
                    </p>
                    {product.is_prescription_required && (
                      <span className="mt-1 inline-block text-[11px] font-bold text-[#087a42]">
                        Perlu resep dokter
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-bold text-[#1555c7]">
                    {formatRupiah(quantity * product.price)}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Form Unggah Resep Dokter (Hanya muncul jika ada obat wajib resep) */}
          {hasPrescriptionItem && (
            <section className="space-y-4 rounded-[16px] border border-[#f5d87a] bg-[#fffdf5] p-5">
              <div>
                <h2 className="text-base font-bold text-[#1555c7]">Unggah resep dokter</h2>
                <p className="text-xs text-[#475569]">
                  Wajib diisi karena keranjang berisi obat keras. Format JPG/PNG, maks. 5 MB.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#10213a]">
                  Nama pasien pada resep
                </label>
                <input
                  type="text"
                  value={patientName}
                  onChange={(e) => {
                    setPatientName(e.target.value);
                    if (imageHash) {
                      setIsDuplicateWarning(
                        checkDuplicatePrescription(
                          imageHash,
                          e.target.value,
                          rxProductIds
                        )
                      );
                    }
                  }}
                  placeholder="Contoh: Justin David"
                  required
                  className="w-full rounded-[12px] border border-[#a8b7cc] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#1555c7]"
                />
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-[16px] border-[1.5px] border-dashed border-[#1555c7] bg-[#ebf4ff] p-6 text-center transition hover:bg-[#dceaff]">
                <FileUp className="h-8 w-8 text-[#1555c7]" />
                <span className="mt-2 text-sm font-bold text-[#1555c7]">
                  {fileName ? fileName : 'Pilih foto resep (JPG / PNG)'}
                </span>
                <span className="mt-1 text-xs text-[#475569]">
                  Pastikan nama pasien, tanggal, dan tanda tangan dokter terbaca jelas
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {imageDataUrl && (
                <div className="rounded-[12px] border border-[#c9ddf7] bg-white p-3">
                  <img
                    src={imageDataUrl}
                    alt="Pratinjau resep"
                    className="mx-auto max-h-48 rounded-lg object-contain"
                  />
                  <p className="mt-2 break-all text-[10px] text-[#475569]">
                    <strong>SHA-256 Hash (FR-10):</strong> {imageHash}
                  </p>
                </div>
              )}

              {isDuplicateWarning && (
                <NoticeBox variant="danger" title="Indikator Duplikat Resep Terdeteksi">
                  <span className="flex items-center gap-1.5">
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    Foto resep atau nama pasien ini terdeteksi pernah digunakan sebelumnya.
                    Apoteker akan meninjau secara ketat saat verifikasi.
                  </span>
                </NoticeBox>
              )}
            </section>
          )}
        </div>

        {/* Kolom Kanan: Ringkasan Pembayaran */}
        <div className="h-fit space-y-4 rounded-[18px] border border-[#a8b7cc] bg-white p-5">
          <h2 className="text-base font-bold text-[#1555c7]">Ringkasan pembayaran</h2>
          <div className="rounded-[12px] bg-[#e8f6ef] p-3 text-xs font-medium text-[#087a42]">
            Kurir reguler • Tarif flat Rp10.000
          </div>

          <div className="space-y-2 border-t border-[#e2eaf2] pt-3 text-sm">
            <div className="flex justify-between">
              <span className="text-[#475569]">Subtotal</span>
              <span className="font-bold text-[#10213a]">{formatRupiah(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#475569]">Ongkir</span>
              <span className="font-semibold text-[#10213a]">
                {formatRupiah(shippingFee)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#e2eaf2] pt-2 text-base">
              <span className="font-bold text-[#10213a]">Total</span>
              <span className="font-bold text-[#1555c7]">{formatRupiah(total)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={selectedItems.length === 0}
            className="w-full cursor-pointer rounded-[16px] bg-[#1555c7] py-3.5 text-sm font-bold text-white transition hover:bg-[#1044a3] disabled:cursor-not-allowed disabled:bg-[#d1d6de] disabled:text-[#636b75]"
          >
            Buat Pesanan
          </button>

          <p className="text-center text-[11px] text-[#475569]">
            {hasPrescriptionItem
              ? 'Obat resep hanya dapat dibayar setelah diverifikasi apoteker.'
              : 'Pesanan akan langsung masuk ke tahap pembayaran.'}
          </p>
        </div>
      </div>
    </form>
  );
}
