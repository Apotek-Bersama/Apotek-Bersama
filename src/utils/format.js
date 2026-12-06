// Helper buat format harga Rupiah, tanggal, dan label status pesanan

export function formatRupiah(amount) {
  return 'Rp' + Number(amount || 0).toLocaleString('id-ID');
}

export function formatDateTime(isoString) {
  if (!isoString) return '-';
  const date = new Date(isoString);
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// Label bahasa Indonesia + warna badge untuk tiap status order
export const ORDER_STATUS_META = {
  waiting_prescription_check: {
    label: 'Menunggu Verifikasi Resep',
    badgeClass: 'bg-[#fff3cc] text-[#865100] border-[#f5d87a]',
    shortText: 'Menunggu verifikasi',
  },
  prescription_rejected: {
    label: 'Resep Ditolak',
    badgeClass: 'bg-[#fff5f5] text-[#b4232b] border-[#fecaca]',
    shortText: 'Perlu perbaikan resep',
  },
  waiting_payment: {
    label: 'Menunggu Pembayaran',
    badgeClass: 'bg-[#e5f2ff] text-[#1555c7] border-[#c9ddf7]',
    shortText: 'Siap dibayar',
  },
  processing: {
    label: 'Diproses',
    badgeClass: 'bg-[#e6f4ee] text-[#087a42] border-[#b7e4cd]',
    shortText: 'Disiapkan apotek',
  },
  shipped: {
    label: 'Dikirim',
    badgeClass: 'bg-[#e5f2ff] text-[#1555c7] border-[#c9ddf7]',
    shortText: 'Dalam pengiriman',
  },
  completed: {
    label: 'Selesai',
    badgeClass: 'bg-[#e6f4ee] text-[#087a42] border-[#b7e4cd]',
    shortText: 'Selesai',
  },
  cancelled: {
    label: 'Dibatalkan',
    badgeClass: 'bg-[#fff5f5] text-[#b4232b] border-[#fecaca]',
    shortText: 'Dibatalkan',
  },
};
