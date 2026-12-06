import {
  ArrowLeft,
  Bell,
  ChevronRight,
  FileText,
  HelpCircle,
  LogOut,
  MapPin,
  RotateCcw,
  Shield,
  User,
} from 'lucide-react';
import { useState } from 'react';
import NoticeBox from '../../components/NoticeBox';
import { useApotek } from '../../context/ApotekContext';
import { formatDateTime } from '../../utils/format';

// Halaman Profil (data diri, alamat tersimpan, resep saya, bantuan, dan logout)

export default function ProfilePage({ onOpenAuth, onOpenAdmin }) {
  const {
    currentUser,
    addresses,
    orders,
    logoutUser,
    saveAddress,
    setPrimaryAddress,
    resetDemoData,
  } = useApotek();

  const [subView, setSubView] = useState('menu'); // 'menu' | 'personal' | 'addresses' | 'prescriptions' | 'help' | 'terms' | 'privacy'
  const [newAddrForm, setNewAddrForm] = useState({
    label: '',
    recipient_name: '',
    phone: '',
    street: '',
    city: '',
    province: '',
    postal_code: '',
    is_primary: true,
  });

  if (!currentUser) {
    return (
      <div className="mx-auto max-w-md rounded-[20px] border border-[#a8b7cc] bg-white p-7 text-center">
        <h1 className="text-xl font-bold text-[#10213a]">Anda belum masuk</h1>
        <p className="mt-2 text-xs text-[#475569]">
          Masuk ke akun Pelanggan atau Admin/Apoteker untuk mengakses profil dan riwayat transaksi.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="mt-5 w-full cursor-pointer rounded-[14px] bg-[#1555c7] py-3 text-sm font-bold text-white"
        >
          Masuk / Daftar
        </button>
      </div>
    );
  }

  const userPrescriptions = orders.filter((o) => o.prescription);

  function handleAddAddress(e) {
    e.preventDefault();
    if (!newAddrForm.label || !newAddrForm.street) return;
    saveAddress(newAddrForm);
    setNewAddrForm({
      label: '',
      recipient_name: '',
      phone: '',
      street: '',
      city: '',
      province: '',
      postal_code: '',
      is_primary: false,
    });
  }

  if (subView !== 'menu') {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <button
          type="button"
          onClick={() => setSubView('menu')}
          className="flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-[#1555c7] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Profil saya
        </button>

        {subView === 'personal' && (
          <div className="rounded-[18px] border border-[#a8b7cc] bg-white p-6 space-y-3">
            <h1 className="text-xl font-bold text-[#10213a]">Data diri</h1>
            <div className="grid gap-3 sm:grid-cols-2 text-sm">
              <div className="rounded-[12px] bg-[#f7faff] p-3">
                <p className="text-xs text-[#475569]">Nama lengkap</p>
                <p className="font-bold text-[#10213a]">{currentUser.name}</p>
              </div>
              <div className="rounded-[12px] bg-[#f7faff] p-3">
                <p className="text-xs text-[#475569]">Email</p>
                <p className="font-bold text-[#10213a]">{currentUser.email}</p>
              </div>
              <div className="rounded-[12px] bg-[#f7faff] p-3">
                <p className="text-xs text-[#475569]">Nomor HP</p>
                <p className="font-bold text-[#10213a]">{currentUser.phone}</p>
              </div>
              <div className="rounded-[12px] bg-[#f7faff] p-3">
                <p className="text-xs text-[#475569]">Peran Akun</p>
                <p className="font-bold text-[#1555c7]">
                  {currentUser.role === 'admin' ? 'Admin / Apoteker' : 'Pelanggan'}
                </p>
              </div>
            </div>
          </div>
        )}

        {subView === 'addresses' && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold text-[#10213a]">Alamat tersimpan</h1>
            {addresses.map((addr) => (
              <div
                key={addr.address_id}
                className="flex items-start justify-between gap-3 rounded-[16px] border border-[#a8b7cc] bg-white p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#10213a]">
                      {addr.label} • {addr.recipient_name}
                    </span>
                    {addr.is_primary && (
                      <span className="rounded-full bg-[#e6f4ee] px-2.5 py-0.5 text-[10px] font-bold text-[#087a42]">
                        Utama
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#475569]">
                    {addr.street}, {addr.city}, {addr.province} {addr.postal_code}
                  </p>
                  <p className="mt-0.5 text-xs text-[#475569]">{addr.phone}</p>
                </div>
                {!addr.is_primary && (
                  <button
                    type="button"
                    onClick={() => setPrimaryAddress(addr.address_id)}
                    className="cursor-pointer rounded-[10px] border border-[#1555c7] px-3 py-1.5 text-xs font-semibold text-[#1555c7]"
                  >
                    Jadikan utama
                  </button>
                )}
              </div>
            ))}

            <form
              onSubmit={handleAddAddress}
              className="space-y-3 rounded-[16px] border border-[#a8b7cc] bg-white p-5"
            >
              <h2 className="text-sm font-bold text-[#10213a]">Tambah alamat baru</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Label (Rumah/Kantor)"
                  value={newAddrForm.label}
                  onChange={(e) => setNewAddrForm({ ...newAddrForm, label: e.target.value })}
                  className="rounded-[10px] border border-[#a8b7cc] px-3 py-2 text-sm"
                  required
                />
                <input
                  type="text"
                  placeholder="Nama penerima"
                  value={newAddrForm.recipient_name}
                  onChange={(e) =>
                    setNewAddrForm({ ...newAddrForm, recipient_name: e.target.value })
                  }
                  className="rounded-[10px] border border-[#a8b7cc] px-3 py-2 text-sm"
                  required
                />
              </div>
              <input
                type="text"
                placeholder="Alamat jalan lengkap"
                value={newAddrForm.street}
                onChange={(e) => setNewAddrForm({ ...newAddrForm, street: e.target.value })}
                className="w-full rounded-[10px] border border-[#a8b7cc] px-3 py-2 text-sm"
                required
              />
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  placeholder="Kota"
                  value={newAddrForm.city}
                  onChange={(e) => setNewAddrForm({ ...newAddrForm, city: e.target.value })}
                  className="rounded-[10px] border border-[#a8b7cc] px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="Provinsi"
                  value={newAddrForm.province}
                  onChange={(e) =>
                    setNewAddrForm({ ...newAddrForm, province: e.target.value })
                  }
                  className="rounded-[10px] border border-[#a8b7cc] px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="Nomor HP"
                  value={newAddrForm.phone}
                  onChange={(e) => setNewAddrForm({ ...newAddrForm, phone: e.target.value })}
                  className="rounded-[10px] border border-[#a8b7cc] px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="cursor-pointer rounded-[12px] bg-[#1555c7] px-4 py-2.5 text-xs font-bold text-white"
              >
                Simpan alamat
              </button>
            </form>
          </div>
        )}

        {subView === 'prescriptions' && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold text-[#10213a]">Resep saya</h1>
            {userPrescriptions.length === 0 ? (
              <NoticeBox variant="info" title="Belum ada resep">
                Dokumen resep yang Anda unggah saat checkout akan tampil di sini.
              </NoticeBox>
            ) : (
              userPrescriptions.map((o) => (
                <div
                  key={o.order_id}
                  className="rounded-[16px] border border-[#a8b7cc] bg-white p-4"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-[#10213a]">
                      {o.prescription.file_name} — {o.prescription.patient_name}
                    </p>
                    <span className="text-xs font-bold text-[#1555c7]">
                      {o.prescription.status.toUpperCase()}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#475569]">
                    Pesanan: {o.order_code} • {formatDateTime(o.created_at)}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {subView === 'help' && (
          <div className="space-y-3 rounded-[18px] border border-[#a8b7cc] bg-white p-6">
            <h1 className="text-xl font-bold text-[#10213a]">Bantuan &amp; Pertanyaan Umum</h1>
            <NoticeBox variant="info" title="Bagaimana foto resep yang jelas?">
              Pastikan nama pasien, tanggal resep, daftar obat, dan tanda tangan dokter
              terbaca dengan pencahayaan yang cukup (format JPG/PNG, maks. 5 MB).
            </NoticeBox>
            <NoticeBox variant="warning" title="Mengapa resep saya belum diverifikasi?">
              Apoteker memeriksa resep secara berurutan pada jam operasional apotek sebelum
              akses pembayaran dibuka.
            </NoticeBox>
          </div>
        )}

        {(subView === 'terms' || subView === 'privacy') && (
          <div className="space-y-3 rounded-[18px] border border-[#a8b7cc] bg-white p-6">
            <h1 className="text-xl font-bold text-[#10213a]">
              {subView === 'terms' ? 'Syarat Layanan' : 'Kebijakan Privasi'}
            </h1>
            <p className="text-sm leading-relaxed text-[#475569]">
              Aplikasi Apotek Bersama mengelola data akun, alamat pengiriman, serta dokumen
              resep medis secara aman hanya untuk keperluan verifikasi apoteker dan
              pemrosesan pesanan obat sesuai ketentuan SKPL &amp; DPPL Apotek Bersama.
            </p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold text-[#10213a]">Profil saya</h1>

      {/* Kartu info akun */}
      <div className="flex items-center gap-4 rounded-[16px] border border-[#a8b7cc] bg-white p-4 shadow-xs">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#e6f4ee] text-lg font-bold text-[#087a42]">
          {currentUser.name.slice(0, 2).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-bold text-[#10213a]">{currentUser.name}</p>
          <p className="truncate text-xs text-[#475569]">{currentUser.email}</p>
          <span className="mt-1 inline-block rounded-full bg-[#edf5ff] px-2.5 py-0.5 text-[10px] font-bold text-[#1555c7]">
            {currentUser.role === 'admin' ? 'Admin / Apoteker' : 'Pelanggan'}
          </span>
        </div>
        {currentUser.role === 'admin' && (
          <button
            type="button"
            onClick={onOpenAdmin}
            className="cursor-pointer rounded-[12px] bg-[#1555c7] px-3.5 py-2 text-xs font-bold text-white"
          >
            Buka Dashboard
          </button>
        )}
      </div>

      {/* Menu Pengaturan */}
      <div className="space-y-2.5">
        {[
          {
            id: 'personal',
            title: 'Data diri',
            desc: 'Nama, email, dan nomor HP',
            Icon: User,
          },
          {
            id: 'addresses',
            title: 'Alamat tersimpan',
            desc: 'Kelola alamat pengiriman',
            Icon: MapPin,
          },
          {
            id: 'prescriptions',
            title: 'Resep saya',
            desc: 'Lihat dokumen resep yang diunggah',
            Icon: FileText,
          },
          {
            id: 'help',
            title: 'Bantuan',
            desc: 'Pertanyaan umum dan hubungi apotek',
            Icon: HelpCircle,
          },
          {
            id: 'terms',
            title: 'Syarat layanan',
            desc: 'Ketentuan penggunaan aplikasi',
            Icon: Bell,
          },
          {
            id: 'privacy',
            title: 'Kebijakan privasi',
            desc: 'Perlindungan data & dokumen resep',
            Icon: Shield,
          },
        ].map(({ id, title, desc, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubView(id)}
            className="flex w-full cursor-pointer items-center gap-3 rounded-[14px] border border-[#a8b7cc] bg-white px-4 py-3.5 text-left transition hover:border-[#1555c7]"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#eff6ff] text-[#1555c7]">
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#10213a]">{title}</p>
              <p className="text-xs text-[#475569]">{desc}</p>
            </div>
            <ChevronRight className="h-4 w-4 text-[#475569]" />
          </button>
        ))}
      </div>

      {/* Tombol Keluar & Reset Data Demo */}
      <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
        <button
          type="button"
          onClick={() => {
            logoutUser();
            onOpenAuth();
          }}
          className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-[14px] border border-[#fecaca] bg-[#fff5f5] py-3 text-sm font-semibold text-[#b4232b]"
        >
          <LogOut className="h-4 w-4" />
          Keluar dari akun
        </button>

        <button
          type="button"
          onClick={resetDemoData}
          className="flex cursor-pointer items-center justify-center gap-2 rounded-[14px] border border-[#a8b7cc] bg-white px-4 py-3 text-xs font-semibold text-[#475569] hover:bg-[#f0f4f8]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Data Demo
        </button>
      </div>
    </div>
  );
}
