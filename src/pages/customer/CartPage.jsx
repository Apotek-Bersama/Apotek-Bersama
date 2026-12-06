import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useState } from 'react';
import NoticeBox from '../../components/NoticeBox';
import { useApotek } from '../../context/ApotekContext';
import { formatRupiah } from '../../utils/format';

// Halaman Keranjang Belanja (atur jumlah item dan pilih yang mau di-checkout)

export default function CartPage({ onBrowseProducts, onProceedCheckout }) {
  const {
    products,
    cartItems,
    updateCartQty,
    toggleCartItem,
    toggleSelectAllCart,
    removeCartItem,
  } = useApotek();

  const [alertMsg, setAlertMsg] = useState('');

  const enrichedItems = cartItems
    .map((item) => ({
      ...item,
      product: products.find((p) => p.product_id === item.product_id),
    }))
    .filter((item) => item.product);

  const selectedItems = enrichedItems.filter((i) => i.is_selected);
  const allSelected =
    enrichedItems.length > 0 && selectedItems.length === enrichedItems.length;
  const hasPrescriptionItem = selectedItems.some(
    (i) => i.product.is_prescription_required
  );
  const subtotal = selectedItems.reduce(
    (sum, i) => sum + i.quantity * i.product.price,
    0
  );

  function handleQtyChange(cartItemId, delta) {
    const res = updateCartQty(cartItemId, delta);
    if (!res.ok && res.message) {
      setAlertMsg(res.message);
    } else {
      setAlertMsg('');
    }
  }

  // Kalau keranjang kosong
  if (enrichedItems.length === 0) {
    return (
      <div className="mx-auto max-w-md rounded-[20px] border border-[#a8b7cc] bg-white p-8 text-center shadow-xs">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#edf5ff] text-[#1555c7]">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#10213a]">
          Keranjang Anda masih kosong
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[#475569]">
          Cari obat dan kebutuhan kesehatan untuk mulai berbelanja di Apotek Bersama.
        </p>
        <button
          type="button"
          onClick={onBrowseProducts}
          className="mt-6 w-full cursor-pointer rounded-[16px] bg-[#1555c7] py-3 text-sm font-bold text-white transition hover:bg-[#1044a3]"
        >
          Cari produk
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#10213a]">Keranjang</h1>
          <p className="text-xs text-[#475569]">
            {selectedItems.length} dari {enrichedItems.length} produk dipilih
          </p>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBrowseProducts}
            className="cursor-pointer text-xs font-bold text-[#1555c7] hover:underline"
          >
            + Tambah obat lain
          </button>
          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#475569]">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={(e) => toggleSelectAllCart(e.target.checked)}
              className="h-4 w-4 rounded accent-[#1555c7]"
            />
            Pilih semua
          </label>
        </div>
      </div>

      {alertMsg && (
        <NoticeBox variant="warning" title="Batas Stok">
          {alertMsg}
        </NoticeBox>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Daftar Item Keranjang */}
        <div className="space-y-3 lg:col-span-2">
          {enrichedItems.map(({ cart_item_id, quantity, is_selected, product }) => (
            <div
              key={cart_item_id}
              className="flex items-start gap-3 rounded-[16px] border border-[#a8b7cc] bg-white p-4 shadow-xs"
            >
              <input
                type="checkbox"
                checked={is_selected}
                onChange={() => toggleCartItem(cart_item_id)}
                className="mt-1 h-4 w-4 cursor-pointer rounded accent-[#1555c7]"
              />

              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[12px] bg-[#ebf3ff] text-2xl font-bold text-[#087a42]">
                {product.image_url ? (
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  '✚'
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#10213a]">{product.name}</h3>
                    <p className="mt-0.5 text-sm font-bold text-[#1555c7]">
                      {formatRupiah(product.price)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeCartItem(cart_item_id)}
                    className="cursor-pointer rounded-lg p-1.5 text-[#475569] hover:bg-[#fff5f5] hover:text-[#b4232b]"
                    title="Hapus item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {product.is_prescription_required && (
                  <span className="mt-1.5 inline-block rounded-full bg-[#fff3cc] px-2.5 py-0.5 text-[10px] font-bold text-[#865100]">
                    RESEP DOKTER
                  </span>
                )}

                <div className="mt-3 flex items-center justify-between">
                  <div className="flex items-center rounded-[8px] bg-[#f2f5fa]">
                    <button
                      type="button"
                      onClick={() => handleQtyChange(cart_item_id, -1)}
                      className="cursor-pointer px-2.5 py-1.5 text-[#10213a] hover:text-[#1555c7]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[28px] text-center text-xs font-bold text-[#10213a]">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleQtyChange(cart_item_id, 1)}
                      className="cursor-pointer px-2.5 py-1.5 text-[#10213a] hover:text-[#1555c7]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <span className="text-xs font-semibold text-[#475569]">
                    Subtotal: {formatRupiah(quantity * product.price)}
                  </span>
                </div>
              </div>
            </div>
          ))}

          {hasPrescriptionItem && (
            <NoticeBox variant="warning" title="Verifikasi resep diperlukan">
              Keranjang Anda memuat obat wajib resep. Anda akan diminta mengunggah foto
              resep dokter (JPG/PNG) pada halaman Checkout sebelum pembayaran.
            </NoticeBox>
          )}
        </div>

        {/* Ringkasan Belanja */}
        <div className="h-fit rounded-[18px] border border-[#a8b7cc] bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-[#10213a]">Ringkasan belanja</h2>
          <div className="mt-4 space-y-2.5 border-t border-[#e8edf5] pt-3 text-sm">
            <div className="flex justify-between">
              <span className="text-[#475569]">Subtotal ({selectedItems.length} item)</span>
              <span className="font-bold text-[#10213a]">{formatRupiah(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#475569]">Ongkos kirim</span>
              <span className="text-xs text-[#475569]">Dihitung saat checkout</span>
            </div>
          </div>

          <button
            type="button"
            disabled={selectedItems.length === 0}
            onClick={onProceedCheckout}
            className="mt-5 w-full cursor-pointer rounded-[16px] bg-[#1555c7] py-3.5 text-sm font-bold text-white transition hover:bg-[#1044a3] disabled:cursor-not-allowed disabled:bg-[#d1d6de] disabled:text-[#636b75]"
          >
            Lanjut ke checkout
          </button>
        </div>
      </div>
    </div>
  );
}
