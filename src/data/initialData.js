// Data awal demo buat jalanin aplikasi kalau belum nyambung ke MySQL

export const INITIAL_USERS = [
  {
    user_id: 1,
    name: 'Justin David',
    email: 'justin@email.com',
    phone: '+62 812-3456-7890',
    password_hash: 'pelanggan123', // Password demo (di production harus di-hash)
    role: 'customer',
    created_at: '2026-10-01T08:00:00Z',
  },
  {
    user_id: 2,
    name: 'Apt. Aurel Arrazaq',
    email: 'admin@apotekbersama.id',
    phone: '+62 811-9988-7766',
    password_hash: 'admin123',
    role: 'admin',
    created_at: '2026-10-01T08:00:00Z',
  },
];

export const INITIAL_ADDRESSES = [
  {
    address_id: 1,
    user_id: 1,
    label: 'Rumah',
    recipient_name: 'Justin David',
    phone: '+62 812-3456-7890',
    street: 'Jl. Contoh No. 12, Darsono',
    city: 'Cirebon',
    province: 'Jawa Barat',
    postal_code: '45123',
    is_primary: true,
  },
  {
    address_id: 2,
    user_id: 1,
    label: 'Kantor',
    recipient_name: 'Justin David',
    phone: '+62 812-3456-7890',
    street: 'Jl. Telekomunikasi No. 1, Dayeuhkolot',
    city: 'Bandung',
    province: 'Jawa Barat',
    postal_code: '40257',
    is_primary: false,
  },
];

// Daftar produk awal apotek
export const INITIAL_PRODUCTS = [
  {
    product_id: 1,
    name: 'Vitamin C 500 mg',
    category: 'Vitamin',
    type_label: 'Suplemen',
    description:
      'Suplemen vitamin C harian untuk membantu menjaga daya tahan tubuh. Periksa informasi pada kemasan dan aturan pakai.',
    price: 18000,
    stock: 24,
    is_prescription_required: false,
    image_url: '/images/products/vitamin-c.jpg',
    created_at: '2026-10-01T08:00:00Z',
  },
  {
    product_id: 2,
    name: 'Multivitamin',
    category: 'Vitamin',
    type_label: 'Suplemen',
    description:
      'Kombinasi vitamin dan mineral esensial untuk membantu memenuhi kebutuhan nutrisi harian.',
    price: 32000,
    stock: 15,
    is_prescription_required: false,
    image_url: '/images/products/multivitamin.svg',
    created_at: '2026-10-01T08:00:00Z',
  },
  {
    product_id: 3,
    name: 'Paracetamol 500 mg',
    category: 'Obat',
    type_label: 'Obat bebas',
    description:
      'Membantu meredakan demam serta nyeri ringan hingga sedang seperti sakit kepala dan sakit gigi.',
    price: 8000,
    stock: 40,
    is_prescription_required: false,
    image_url: '/images/products/paracetamol.jpg',
    created_at: '2026-10-01T08:00:00Z',
  },
  {
    product_id: 4,
    name: 'Amoxicillin 500 mg',
    category: 'Obat',
    type_label: 'Antibiotik • Resep dokter',
    description:
      'Antibiotik golongan penisilin untuk infeksi bakteri. Gunakan sesuai petunjuk dokter dan wajib menyertakan resep.',
    price: 24000,
    stock: 12,
    is_prescription_required: true,
    image_url: '/images/products/amoxicillin.svg',
    created_at: '2026-10-01T08:00:00Z',
  },
  {
    product_id: 5,
    name: 'Termometer Digital',
    category: 'P3K',
    type_label: 'Alat kesehatan',
    description:
      'Alat pengukur suhu tubuh digital yang cepat, akurat, dan mudah dibaca untuk penggunaan di rumah.',
    price: 45000,
    stock: 3, // Sengaja dibuat < 5 biar muncul di peringatan stok menipis
    is_prescription_required: false,
    image_url: '/images/products/termometer.jpg',
    created_at: '2026-10-01T08:00:00Z',
  },
  {
    product_id: 6,
    name: 'Antiseptik Luka 100 ml',
    category: 'Perawatan',
    type_label: 'Perawatan luka',
    description:
      'Cairan antiseptik untuk membersihkan luka ringan agar terhindar dari infeksi.',
    price: 16000,
    stock: 2, // Sengaja dibuat < 5 biar muncul di peringatan stok menipis
    is_prescription_required: false,
    image_url: '/images/products/antiseptik.svg',
    created_at: '2026-10-01T08:00:00Z',
  },
  {
    product_id: 7,
    name: 'Cefadroxil 500 mg',
    category: 'Obat',
    type_label: 'Antibiotik • Resep dokter',
    description:
      'Antibiotik sefalosporin generasi pertama. Pembelian wajib melampirkan foto resep dokter yang sah.',
    price: 28000,
    stock: 8,
    is_prescription_required: true,
    image_url: '/images/products/cefadroxil.svg',
    created_at: '2026-10-01T08:00:00Z',
  },
  {
    product_id: 8,
    name: 'Plester Luka Kotak (10 pcs)',
    category: 'P3K',
    type_label: 'Perlengkapan P3K',
    description:
      'Plester pelindung luka steril dengan perekat nyaman dan tahan air.',
    price: 12000,
    stock: 19,
    is_prescription_required: false,
    image_url: '/images/products/plester.svg',
    created_at: '2026-10-01T08:00:00Z',
  },
];

// Gambar resep contoh berbentuk SVG biar langsung bisa dicek di menu Admin
const DEMO_PRESCRIPTION_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="280" viewBox="0 0 420 280">
      <rect width="420" height="280" fill="#fffef7" stroke="#cbd5e1" stroke-width="2"/>
      <text x="24" y="36" font-family="sans-serif" font-size="15" font-weight="bold" fill="#1555c7">KLINIK SEHAT BERSAMA</text>
      <text x="24" y="54" font-family="sans-serif" font-size="11" fill="#475569">dr. Pratama Wijaya • SIP: 446/2026/ID</text>
      <line x1="24" y1="68" x2="396" y2="68" stroke="#94a3b8" stroke-width="1"/>
      <text x="24" y="94" font-family="sans-serif" font-size="12" fill="#10213a">Pasien: Justin David   |   Tgl: 02/12/2026</text>
      <text x="24" y="130" font-family="serif" font-size="22" font-weight="bold" fill="#10213a">R/</text>
      <text x="58" y="130" font-family="sans-serif" font-size="14" font-weight="bold" fill="#10213a">Amoxicillin 500 mg   No. X</text>
      <text x="58" y="152" font-family="sans-serif" font-size="12" fill="#475569">S 3 dd 1 tab (habiskan)</text>
      <text x="270" y="235" font-family="sans-serif" font-size="11" fill="#475569">Tanda tangan dokter:</text>
      <path d="M275 215 Q305 190 330 212 T375 205" fill="none" stroke="#1555c7" stroke-width="2"/>
    </svg>`
  );

export const INITIAL_ORDERS = [
  {
    order_id: 1001,
    order_code: 'AB-2026-001284',
    user_id: 1,
    shipping_address: 'Rumah • Justin David — Jl. Contoh No. 12, Cirebon, Jawa Barat (+62 812-3456-7890)',
    subtotal: 42000,
    shipping_fee: 10000,
    total: 52000,
    status: 'waiting_prescription_check',
    created_at: '2026-12-02T08:15:00Z',
    items: [
      {
        order_item_id: 1,
        product_id: 1,
        product_name: 'Vitamin C 500 mg',
        quantity: 1,
        unit_price: 18000,
        is_prescription_required: false,
      },
      {
        order_item_id: 2,
        product_id: 4,
        product_name: 'Amoxicillin 500 mg',
        quantity: 1,
        unit_price: 24000,
        is_prescription_required: true,
      },
    ],
    prescription: {
      prescription_id: 501,
      patient_name: 'Justin David',
      file_name: 'resep-dokter.jpg',
      image_data_url: DEMO_PRESCRIPTION_SVG,
      image_hash: 'demo-sha256-9a3f88c21d4b01e7f2a01b44c99e1102',
      is_duplicate: false,
      status: 'pending',
      rejection_reason: '',
      verified_by: null,
      verified_at: null,
    },
    payment: null,
  },
  {
    order_id: 1002,
    order_code: 'AB-2026-001103',
    user_id: 1,
    shipping_address: 'Rumah • Justin David — Jl. Contoh No. 12, Cirebon, Jawa Barat (+62 812-3456-7890)',
    subtotal: 32000,
    shipping_fee: 10000,
    total: 42000,
    status: 'completed',
    created_at: '2026-10-08T10:30:00Z',
    items: [
      {
        order_item_id: 3,
        product_id: 2,
        product_name: 'Multivitamin',
        quantity: 1,
        unit_price: 32000,
        is_prescription_required: false,
      },
    ],
    prescription: null,
    payment: {
      payment_id: 301,
      amount: 42000,
      payment_method: 'QRIS',
      status: 'paid',
      provider_reference: 'QRIS-20261008-1103',
      paid_at: '2026-10-08T10:35:00Z',
    },
  },
  {
    order_id: 1003,
    order_code: 'AB-2026-000982',
    user_id: 1,
    shipping_address: 'Rumah • Justin David — Jl. Contoh No. 12, Cirebon, Jawa Barat (+62 812-3456-7890)',
    subtotal: 15000,
    shipping_fee: 10000,
    total: 25000,
    status: 'cancelled',
    created_at: '2026-10-05T14:20:00Z',
    items: [
      {
        order_item_id: 4,
        product_id: 3,
        product_name: 'Paracetamol 500 mg',
        quantity: 2,
        unit_price: 8000,
        is_prescription_required: false,
      },
    ],
    prescription: null,
    payment: null,
  },
];
