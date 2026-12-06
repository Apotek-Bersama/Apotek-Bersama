import { ArrowRight, Heart, Plus, Search, ShieldPlus, Sparkles } from 'lucide-react';
import { BrandMark } from '../../components/BrandLogo';
import ProductCard from '../../components/ProductCard';
import { useApotek } from '../../context/ApotekContext';

// Halaman Beranda: sapaan, banner utama, kategori, dan produk pilihan

const CATEGORIES = [
  { id: 'Obat', label: 'Obat', Icon: Plus, iconBg: 'bg-[#e8f0fe] text-[#1555c7]' },
  { id: 'Vitamin', label: 'Vitamin', Icon: Heart, iconBg: 'bg-[#ffe8ee] text-[#e11d48]' },
  { id: 'Perawatan', label: 'Perawatan', Icon: Sparkles, iconBg: 'bg-[#e6f4ee] text-[#087a42]' },
  { id: 'P3K', label: 'P3K', Icon: ShieldPlus, iconBg: 'bg-[#fff3cc] text-[#b45309]' },
];

export default function HomePage({
  onSelectCategory,
  onOpenSearch,
  onOpenProduct,
  onQuickAdd,
}) {
  const { currentUser, products } = useApotek();

  // Ambil nama depan yang natural (lewati gelar seperti "Apt." atau "dr.")
  const firstName = currentUser
    ? currentUser.name
        .split(' ')
        .find((part) => !part.endsWith('.')) || currentUser.name.split(' ')[0]
    : '';

  return (
    <div className="space-y-6">
      {/* Sapaan Pengguna */}
      <div>
        <h1 className="text-2xl font-bold text-[#10213a] md:text-3xl">
          Halo{firstName ? `, ${firstName}` : ''}! Selamat datang
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Temukan kebutuhan kesehatan Anda dengan mudah dan aman.
        </p>
      </div>

      {/* Kolom Pencarian Khusus Mobile (Desktop sudah punya di Navbar) */}
      <button
        type="button"
        onClick={onOpenSearch}
        className="flex w-full cursor-pointer items-center gap-3 rounded-[14px] border border-[#a8b7cc] bg-white px-4 py-3 text-left text-sm text-[#475569] shadow-xs md:hidden"
      >
        <Search className="h-4 w-4 text-[#475569]" />
        <span>Cari obat, vitamin, dan lainnya</span>
      </button>

      {/* Banner utama */}
      <div className="flex items-center justify-between gap-3 rounded-[22px] border border-[#c9ddf7] bg-gradient-to-r from-[#e8f0fe] via-[#eef5ff] to-[#f0f7ff] pl-5 pr-2 py-5 sm:pl-7 sm:pr-5 sm:py-6">
        <div className="min-w-0 flex-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 shadow-2xs">
            <BrandMark className="h-4 w-4" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#1555c7]">
              APOTEK BERSAMA
            </span>
          </div>
          <h2 className="mt-2.5 text-xl font-bold leading-snug text-[#10213a] sm:text-2xl md:text-[26px]">
            Jaga kesehatan setiap hari
          </h2>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#475569] sm:text-sm">
            Obat bebas (OTC) &amp; tebus resep dokter diverifikasi apoteker resmi.
          </p>
          <button
            type="button"
            onClick={onOpenSearch}
            className="mt-3.5 inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] bg-[#1555c7] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#1044a3]"
          >
            Cari Obat Sekarang
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="w-[125px] shrink-0 sm:w-[170px] md:w-[190px]">
          <img
            src="/images/login-hero-art.png"
            alt="Ilustrasi Apotek Bersama"
            className="block h-auto w-full object-contain"
          />
        </div>
      </div>

      {/* Kategori */}
      <section>
        <h2 className="mb-3 text-lg font-bold text-[#10213a]">Kategori</h2>
        <div className="grid grid-cols-4 gap-2.5 sm:gap-4">
          {CATEGORIES.map(({ id, label, Icon, iconBg }) => (
            <button
              key={id}
              type="button"
              onClick={() => onSelectCategory(id)}
              className="group flex cursor-pointer flex-col items-center gap-2 rounded-[18px] border border-[#c9ddf7] bg-white p-3.5 shadow-2xs transition hover:-translate-y-0.5 hover:border-[#1555c7] hover:bg-[#edf5ff]"
            >
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-[12px] transition group-hover:scale-105 ${iconBg}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <span className="text-xs font-semibold text-[#10213a]">{label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Produk Pilihan */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#10213a]">Produk pilihan</h2>
          <button
            type="button"
            onClick={onOpenSearch}
            className="cursor-pointer text-xs font-semibold text-[#1555c7] hover:underline"
          >
            Lihat semua →
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
          {products.slice(0, 8).map((product) => (
            <ProductCard
              key={product.product_id}
              product={product}
              onOpenDetail={onOpenProduct}
              onQuickAdd={onQuickAdd}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
