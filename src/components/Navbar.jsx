import {
  FileText,
  Home,
  LayoutDashboard,
  Search,
  ShoppingCart,
  User,
} from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useApotek } from '../context/ApotekContext';

// Navbar atas buat laptop/desktop, menu bawah buat tampilan HP

const TABS = [
  { id: 'home', label: 'Beranda', Icon: Home },
  { id: 'search', label: 'Cari', Icon: Search },
  { id: 'orders', label: 'Pesanan', Icon: FileText },
  { id: 'profile', label: 'Profil', Icon: User },
];

export default function Navbar({
  activePage,
  onNavigate,
  searchQuery,
  onSearchChange,
  cartAnimating = false,
}) {
  const { currentUser, totalCartCount } = useApotek();

  return (
    <>
      {/* Navbar bagian atas */}
      <header className="sticky top-0 z-30 border-b border-[#a8b7cc]/70 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          {/* Logo */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="cursor-pointer text-left"
          >
            <BrandLogo compact />
          </button>

          {/* Search bar (tampil di layar sedang/besar) */}
          <div className="hidden flex-1 max-w-md md:block">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  if (activePage !== 'search') onNavigate('search');
                }}
                placeholder="Cari obat, vitamin, dan alat kesehatan..."
                className="w-full rounded-[12px] border border-[#a8b7cc] bg-[#f7faff] py-2 pl-10 pr-4 text-sm text-[#10213a] outline-none transition focus:border-[#1555c7] focus:bg-white"
              />
            </div>
          </div>

          {/* Menu navigasi desktop */}
          <nav className="hidden items-center gap-1 md:flex">
            {TABS.map(({ id, label }) => {
              const isActive = activePage === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavigate(id)}
                  className={`cursor-pointer rounded-[10px] px-3 py-2 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-[#dceaff] text-[#1555c7]'
                      : 'text-[#475569] hover:bg-[#f0f4f8] hover:text-[#10213a]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Tombol keranjang, admin, sama profil */}
          <div className="flex items-center gap-2">
            {currentUser?.role === 'admin' && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className={`flex cursor-pointer items-center gap-1.5 rounded-[12px] border px-3 py-2 text-xs font-bold transition ${
                  activePage === 'admin'
                    ? 'border-[#1555c7] bg-[#1555c7] text-white'
                    : 'border-[#c9ddf7] bg-[#edf5ff] text-[#1555c7] hover:bg-[#dceaff]'
                }`}
              >
                <LayoutDashboard className="h-4 w-4" />
                <span className="hidden sm:inline">Dashboard Admin</span>
                <span className="sm:hidden">Admin</span>
              </button>
            )}

            <button
              id="navbar-cart-button"
              type="button"
              onClick={() => onNavigate('cart')}
              className={`relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-[12px] border border-[#a8b7cc] bg-white text-[#10213a] transition hover:border-[#1555c7] ${
                cartAnimating ? 'animate-cart-pop border-[#1555c7] bg-[#edf5ff]' : ''
              }`}
              aria-label="Keranjang belanja"
            >
              <ShoppingCart className="h-5 w-5" />
              {totalCartCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#b4232b] px-1 text-[11px] font-bold text-white">
                  {totalCartCount}
                </span>
              )}
            </button>

            {!currentUser ? (
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="cursor-pointer rounded-[12px] bg-[#1555c7] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#1044a3]"
              >
                Masuk
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="hidden cursor-pointer items-center gap-2 rounded-[12px] border border-[#c9ddf7] bg-[#f7faff] px-3 py-1.5 text-left md:flex"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#e6f4ee] text-xs font-bold text-[#087a42]">
                  {currentUser.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="leading-tight">
                  <p className="max-w-[145px] truncate text-xs font-bold text-[#10213a]">
                    {currentUser.name}
                  </p>
                  <p className="text-[10px] text-[#475569]">
                    {currentUser.role === 'admin' ? 'Apoteker' : 'Pelanggan'}
                  </p>
                </div>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Menu navigasi bawah khusus HP */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#a8b7cc] bg-white md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-4 px-1 py-1">
          {TABS.map(({ id, label, Icon }) => {
            const isActive = activePage === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-[12px] py-2 transition ${
                  isActive ? 'bg-[#dceaff] text-[#1555c7]' : 'text-[#475569]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="mt-1 text-[11px] font-bold leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
