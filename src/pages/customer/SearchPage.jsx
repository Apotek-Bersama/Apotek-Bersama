import { Search, X } from 'lucide-react';
import { useState } from 'react';
import NoticeBox from '../../components/NoticeBox';
import ProductCard from '../../components/ProductCard';
import { useApotek } from '../../context/ApotekContext';

// Halaman Cari & Filter Obat (cari nama obat, filter kategori, dan filter OTC/resep)

const CATEGORY_LIST = ['Semua', 'Obat', 'Vitamin', 'Perawatan', 'P3K'];

export default function SearchPage({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  onOpenProduct,
  onQuickAdd,
}) {
  const { products } = useApotek();
  const [prescriptionFilter, setPrescriptionFilter] = useState('all'); // 'all' | 'otc' | 'rx'

  const filteredProducts = products.filter((p) => {
    const matchesKeyword =
      !searchQuery.trim() ||
      p.name.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.trim().toLowerCase());

    const matchesCategory =
      selectedCategory === 'Semua' || p.category === selectedCategory;

    const matchesType =
      prescriptionFilter === 'all' ||
      (prescriptionFilter === 'otc' && !p.is_prescription_required) ||
      (prescriptionFilter === 'rx' && p.is_prescription_required);

    return matchesKeyword && matchesCategory && matchesType;
  });

  function resetFilters() {
    onSearchChange('');
    onCategoryChange('Semua');
    setPrescriptionFilter('all');
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#10213a]">Cari produk</h1>
        <p className="mt-1 text-xs text-[#475569]">
          Temukan obat bebas (OTC), suplemen, alat kesehatan, maupun obat wajib resep.
        </p>
      </div>

      {/* Kolom Pencarian */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="paracetamol, vitamin, amoxicillin..."
          className="w-full rounded-[14px] border-[1.5px] border-[#a8b7cc] bg-white py-3 pl-10 pr-10 text-sm outline-none focus:border-[#1555c7]"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 cursor-pointer text-[#475569] hover:text-[#10213a]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Filter Kategori & Jenis Obat */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {CATEGORY_LIST.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onCategoryChange(cat)}
              className={`cursor-pointer rounded-[14px] border px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedCategory === cat
                  ? 'border-[#c9ddf7] bg-[#e5f2ff] text-[#1555c7]'
                  : 'border-[#a8b7cc] bg-white text-[#475569] hover:bg-[#f0f4f8]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <select
          value={prescriptionFilter}
          onChange={(e) => setPrescriptionFilter(e.target.value)}
          className="rounded-[12px] border border-[#a8b7cc] bg-white px-3 py-1.5 text-xs font-semibold text-[#10213a] outline-none focus:border-[#1555c7]"
        >
          <option value="all">Semua Jenis</option>
          <option value="otc">Obat Bebas (OTC)</option>
          <option value="rx">Wajib Resep Dokter</option>
        </select>
      </div>

      {/* Ringkasan Hasil */}
      <p className="text-xs font-medium text-[#475569]">
        {filteredProducts.length} produk ditemukan
      </p>

      {/* Daftar hasil pencarian (atau pesan kosong kalau nggak ketemu) */}
      {filteredProducts.length === 0 ? (
        <div className="space-y-3">
          <NoticeBox variant="warning" title="Produk obat yang Anda cari tidak ditemukan">
            Coba gunakan kata kunci lain atau atur ulang filter pencarian.
          </NoticeBox>
          <button
            type="button"
            onClick={resetFilters}
            className="cursor-pointer rounded-[12px] bg-[#1555c7] px-4 py-2 text-xs font-bold text-white"
          >
            Reset filter pencarian
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.product_id}
              product={product}
              layout="list"
              onOpenDetail={onOpenProduct}
              onQuickAdd={onQuickAdd}
            />
          ))}
        </div>
      )}
    </div>
  );
}
