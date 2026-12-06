import { Check, Plus, ShoppingCart } from 'lucide-react';
import { useState } from 'react';
import { formatRupiah } from '../utils/format';

// Card buat nampilin produk di Beranda dan halaman Cari

export default function ProductCard({ product, onOpenDetail, onQuickAdd, layout = 'grid' }) {
  const [justAdded, setJustAdded] = useState(false);
  const isOutOfStock = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock < 5;

  function handleAddClick(e) {
    e.stopPropagation();
    onQuickAdd(product, 1, e);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 750);
  }

  if (layout === 'list') {
    return (
      <div
        onClick={() => onOpenDetail(product)}
        className="flex cursor-pointer items-center gap-3.5 rounded-[16px] border border-[#a8b7cc] bg-white p-3.5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition hover:border-[#1555c7] hover:shadow-md"
      >
        <div className="flex h-[68px] w-[68px] shrink-0 items-center justify-center overflow-hidden rounded-[12px] bg-[#eaf3ff] text-2xl font-bold text-[#087a42]">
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
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="truncate text-[14px] font-bold text-[#10213a]">{product.name}</h3>
            {product.is_prescription_required && (
              <span className="rounded-full bg-[#fff3cc] px-2 py-0.5 text-[10px] font-bold text-[#865100]">
                WAJIB RESEP
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[12px] text-[#475569]">
            {product.type_label || product.category} • Stok: {product.stock}
          </p>
          <p className="mt-1 text-[14px] font-bold text-[#1555c7]">
            {formatRupiah(product.price)}
          </p>
        </div>
        {onQuickAdd && (
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleAddClick}
            className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-white transition active:scale-95 disabled:cursor-not-allowed disabled:bg-[#d1d6de] disabled:text-[#636b75] ${
              justAdded ? 'bg-[#087a42]' : 'bg-[#1555c7] hover:bg-[#1044a3]'
            }`}
            title="Tambah ke keranjang"
          >
            {justAdded ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      onClick={() => onOpenDetail(product)}
      className="flex cursor-pointer flex-col justify-between rounded-[16px] border border-[#a8b7cc] bg-white p-3.5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition hover:-translate-y-0.5 hover:border-[#1555c7] hover:shadow-md"
    >
      <div>
        <div className="relative flex h-28 w-full items-center justify-center overflow-hidden rounded-[12px] bg-[#edf5ff] text-3xl font-bold text-[#087a42]">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          ) : (
            '✚'
          )}
          {product.is_prescription_required ? (
            <span className="absolute right-2 top-2 rounded-full bg-[#fff3cc] px-2 py-0.5 text-[10px] font-bold text-[#865100]">
              Resep
            </span>
          ) : (
            <span className="absolute right-2 top-2 rounded-full bg-[#e6f4ee] px-2 py-0.5 text-[10px] font-semibold text-[#087a42]">
              OTC
            </span>
          )}
        </div>
        <h3 className="mt-3 line-clamp-2 text-[14px] font-bold text-[#10213a]">
          {product.name}
        </h3>
        <p className="mt-0.5 text-[12px] text-[#475569]">{product.category}</p>
      </div>

      <div className="mt-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[14px] font-bold text-[#1555c7]">
            {formatRupiah(product.price)}
          </p>
          <span
            className={`text-[11px] font-medium ${
              isOutOfStock
                ? 'text-[#b4232b]'
                : isLowStock
                ? 'text-[#865100]'
                : 'text-[#475569]'
            }`}
          >
            {isOutOfStock ? 'Habis' : `Stok: ${product.stock}`}
          </span>
        </div>

        {onQuickAdd && (
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleAddClick}
            className={`mt-2.5 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[12px] px-3 py-2 text-[12px] font-semibold text-white transition active:scale-95 disabled:cursor-not-allowed disabled:bg-[#d1d6de] disabled:text-[#636b75] ${
              justAdded ? 'bg-[#087a42]' : 'bg-[#1555c7] hover:bg-[#1044a3]'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Ditambahkan
              </>
            ) : (
              <>
                <ShoppingCart className="h-3.5 w-3.5" />
                {isOutOfStock ? 'Stok Habis' : 'Tambah'}
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
