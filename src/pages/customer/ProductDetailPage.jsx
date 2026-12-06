import { ArrowLeft, Minus, Plus, ShoppingCart } from 'lucide-react';
import { useState } from 'react';
import NoticeBox from '../../components/NoticeBox';
import { formatRupiah } from '../../utils/format';

// Halaman Detail Produk (info obat, tanda wajib resep, dan tombol masuk keranjang)

export default function ProductDetailPage({ product, onBack, onAddToCart }) {
  const [qty, setQty] = useState(1);

  if (!product) {
    return (
      <div className="rounded-[16px] border border-[#a8b7cc] bg-white p-6 text-center">
        <p className="text-sm text-[#475569]">Produk tidak ditemukan.</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-3 cursor-pointer text-sm font-bold text-[#1555c7]"
        >
          ← Kembali
        </button>
      </div>
    );
  }

  const isOutOfStock = product.stock <= 0;

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-[#1555c7] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke katalog
      </button>

      <div className="grid gap-6 rounded-[20px] border border-[#a8b7cc] bg-white p-5 shadow-xs md:grid-cols-2 md:p-7">
        {/* Area Ilustrasi Produk */}
        <div className="flex flex-col items-center justify-center overflow-hidden rounded-[18px] bg-[#eef4ff]">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="h-full max-h-72 w-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center py-12">
              <span className="text-6xl font-semibold text-[#087a42]">✚</span>
              <span className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                ILUSTRASI PRODUK
              </span>
            </div>
          )}
        </div>

        {/* Informasi & Aksi */}
        <div className="flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#edf5ff] px-3 py-1 text-xs font-semibold text-[#1555c7]">
                {product.category}
              </span>
              {product.is_prescription_required ? (
                <span className="rounded-full bg-[#fff3cc] px-3 py-1 text-xs font-bold text-[#865100]">
                  Wajib Resep Dokter
                </span>
              ) : (
                <span className="rounded-full bg-[#e6f4ee] px-3 py-1 text-xs font-semibold text-[#087a42]">
                  Obat Bebas (OTC)
                </span>
              )}
            </div>

            <h1 className="text-2xl font-bold text-[#10213a]">{product.name}</h1>
            <p className="text-sm text-[#475569]">
              {product.type_label || product.category} • Informasi sesuai kemasan
            </p>

            <div className="flex items-baseline justify-between border-y border-[#e2eaf2] py-3">
              <span className="text-2xl font-bold text-[#1555c7]">
                {formatRupiah(product.price)}
              </span>
              <span
                className={`text-xs font-semibold ${
                  isOutOfStock ? 'text-[#b4232b]' : 'text-[#087a42]'
                }`}
              >
                {isOutOfStock ? 'Stok habis' : `Tersedia: ${product.stock} unit`}
              </span>
            </div>

            {product.is_prescription_required && (
              <NoticeBox variant="warning" title="Memerlukan resep dokter">
                Unggah resep yang valid saat checkout. Pesanan harus diverifikasi apoteker
                sebelum dapat dibayar dan diproses.
              </NoticeBox>
            )}

            <div>
              <h2 className="text-sm font-bold text-[#10213a]">Informasi produk</h2>
              <p className="mt-1 text-sm leading-relaxed text-[#475569]">
                {product.description}
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            {/* Pengatur Kuantitas */}
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-[#475569]">Jumlah:</span>
              <div className="flex items-center rounded-[10px] border border-[#a8b7cc] bg-[#f7faff]">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="cursor-pointer px-3 py-2 text-[#10213a] hover:text-[#1555c7]"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[32px] text-center text-sm font-bold text-[#10213a]">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}
                  className="cursor-pointer px-3 py-2 text-[#10213a] hover:text-[#1555c7]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={(e) => onAddToCart(product, qty, e)}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[16px] bg-[#1555c7] py-3.5 text-sm font-bold text-white transition active:scale-95 hover:bg-[#1044a3] disabled:cursor-not-allowed disabled:bg-[#d1d6de] disabled:text-[#636b75]"
            >
              <ShoppingCart className="h-4 w-4" />
              {isOutOfStock ? 'Stok Habis' : 'Tambah ke keranjang'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
