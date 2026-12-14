import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, Phone, User } from 'lucide-react';
import BrandLogo from '../../components/BrandLogo';
import NoticeBox from '../../components/NoticeBox';
import { useApotek } from '../../context/ApotekContext';

// Halaman Login, Daftar Akun, Verifikasi OTP, dan Lupa Kata Sandi

export default function AuthPage({ onSuccess, onOpenLegal }) {
  const { loginUser, registerCustomer } = useApotek();

  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'otp' | 'forgot'
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Form Login
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Form Registrasi
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);

  // Form OTP & Lupa Sandi
  const [otpDigits, setOtpDigits] = useState(['1', '2', '3', '4', '5', '6']);
  const [forgotInput, setForgotInput] = useState('');

  async function handleLoginSubmit(e) {
    e.preventDefault();
    setError('');
    const result = await loginUser(identifier, password);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    onSuccess(result.user);
  }

  async function handleDemoLogin(email, pass) {
    setError('');
    const result = await loginUser(email, pass);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    onSuccess(result.user);
  }

  async function handleRegisterSubmit(e) {
    e.preventDefault();
    setError('');
    if (!regName.trim() || !regEmail.trim() || !regPhone.trim() || !regPassword) {
      setError('Semua kolom wajib diisi lengkap.');
      return;
    }
    if (regPassword.length < 8) {
      setError('Kata sandi minimal 8 karakter.');
      return;
    }
    if (regPassword !== regConfirm) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }
    if (!agreeTerms) {
      setError('Anda harus menyetujui Syarat Layanan dan Kebijakan Privasi.');
      return;
    }

    const result = await registerCustomer({
      name: regName,
      email: regEmail,
      phone: regPhone,
      password: regPassword,
    });
    if (!result.ok) {
      setError(result.message);
      return;
    }
    // Lanjut ke halaman input kode OTP
    setMode('otp');
  }

  return (
    <div className="min-h-screen bg-[#f5f7fa] px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-[440px] overflow-hidden rounded-[28px] border border-[#c9ddf7] bg-white shadow-sm">
        {/* Bagian atas: logo + teks di kiri, ilustrasi di kanan */}
        <div className="bg-gradient-to-r from-[#e8f0fe] to-[#f0f7ff] pl-6 pr-2 pb-6 pt-6">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1 pb-2">
              <BrandLogo />
              <p className="mt-3 text-[12.5px] leading-relaxed text-[#475569]">
                Masuk ke akun Anda untuk melanjutkan dan nikmati berbagai layanan kesehatan di Apotek Bersama.
              </p>
            </div>
            <div className="w-[155px] shrink-0 sm:w-[175px]">
              <img
                src="/images/login-hero-art.png"
                alt="Ilustrasi Apotek Bersama"
                className="block w-full h-auto object-contain"
              />
            </div>
          </div>
        </div>

        {/* Form putih di bawah hero */}
        <div className="-mt-5 rounded-t-[24px] bg-white px-6 pb-6 pt-6">
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <h1 className="text-2xl font-bold text-[#10213a]">Selamat datang kembali</h1>
                <p className="mt-1 text-[13px] text-[#475569]">
                  Masuk untuk melanjutkan belanja kebutuhan kesehatan.
                </p>
              </div>

              {error && (
                <NoticeBox variant="danger" title="Gagal Masuk">
                  {error}
                </NoticeBox>
              )}

              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[#10213a]">
                  Email atau nomor HP
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Masukkan email atau nomor HP"
                    required
                    className="w-full rounded-[14px] border-[1.5px] border-[#a8b7cc] py-3 pl-10 pr-4 text-sm outline-none focus:border-[#1555c7]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[#10213a]">
                  Kata sandi
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    required
                    className="w-full rounded-[14px] border-[1.5px] border-[#a8b7cc] py-3 pl-10 pr-10 text-sm outline-none focus:border-[#1555c7]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 cursor-pointer text-[#475569]"
                  >
                    {showPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="text-right">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setMode('forgot');
                  }}
                  className="cursor-pointer text-[13px] font-semibold text-[#1555c7] hover:underline"
                >
                  Lupa kata sandi?
                </button>
              </div>

              <button
                type="submit"
                className="w-full cursor-pointer rounded-[16px] bg-[#1555c7] py-3.5 text-sm font-bold text-white transition hover:bg-[#1044a3]"
              >
                Masuk
              </button>

              <div className="text-center text-[13px]">
                <span className="text-[#475569]">Belum punya akun? </span>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setMode('register');
                  }}
                  className="cursor-pointer font-semibold text-[#1555c7] hover:underline"
                >
                  Daftar
                </button>
              </div>

              <p className="text-center text-[11px] text-[#475569]">
                Dengan masuk, Anda menyetujui{' '}
                <button
                  type="button"
                  onClick={() => onOpenLegal?.('terms')}
                  className="cursor-pointer font-semibold text-[#1555c7] underline"
                >
                  Syarat Layanan
                </button>{' '}
                dan{' '}
                <button
                  type="button"
                  onClick={() => onOpenLegal?.('privacy')}
                  className="cursor-pointer font-semibold text-[#1555c7] underline"
                >
                  Kebijakan Privasi
                </button>
                .
              </p>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="cursor-pointer rounded-full p-1.5 text-[#10213a] hover:bg-[#f0f4f8]"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <div>
                  <h1 className="text-xl font-bold text-[#10213a]">Buat akun</h1>
                  <p className="text-[12px] text-[#475569]">
                    Daftar untuk pengalaman belanja yang lebih mudah.
                  </p>
                </div>
              </div>

              {error && (
                <NoticeBox variant="danger" title="Periksa Data">
                  {error}
                </NoticeBox>
              )}

              <div>
                <label className="mb-1 block text-[12px] font-semibold text-[#10213a]">
                  Nama lengkap
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
                  <input
                    type="text"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Sesuai identitas"
                    className="w-full rounded-[12px] border-[1.5px] border-[#a8b7cc] py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#1555c7]"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#10213a]">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="w-full rounded-[12px] border-[1.5px] border-[#a8b7cc] py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#1555c7]"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#10213a]">
                    Nomor HP
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
                    <input
                      type="tel"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="08xxxxxxxxxx"
                      className="w-full rounded-[12px] border-[1.5px] border-[#a8b7cc] py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#1555c7]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#10213a]">
                    Kata sandi
                  </label>
                  <input
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Minimal 8 karakter"
                    className="w-full rounded-[12px] border-[1.5px] border-[#a8b7cc] px-3.5 py-2.5 text-sm outline-none focus:border-[#1555c7]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#10213a]">
                    Konfirmasi kata sandi
                  </label>
                  <input
                    type="password"
                    value={regConfirm}
                    onChange={(e) => setRegConfirm(e.target.value)}
                    placeholder="Ulangi kata sandi"
                    className="w-full rounded-[12px] border-[1.5px] border-[#a8b7cc] px-3.5 py-2.5 text-sm outline-none focus:border-[#1555c7]"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[#475569]">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#1555c7]"
                />
                Saya menyetujui Syarat Layanan dan Kebijakan Privasi.
              </label>

              <button
                type="submit"
                className="w-full cursor-pointer rounded-[16px] bg-[#1555c7] py-3.5 text-sm font-bold text-white transition hover:bg-[#1044a3]"
              >
                Buat akun
              </button>
            </form>
          )}

          {mode === 'otp' && (
            <div className="space-y-5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="cursor-pointer rounded-full p-1.5 text-[#10213a] hover:bg-[#f0f4f8]"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <h1 className="text-xl font-bold text-[#10213a]">Verifikasi nomor</h1>
              </div>

              <p className="text-sm text-[#475569]">
                Masukkan kode 6 digit yang kami kirim ke nomor HP Anda{' '}
                <strong className="text-[#10213a]">{regPhone || '+62 812 •••• ••90'}</strong>.
              </p>

              <div className="grid grid-cols-6 gap-2">
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    type="text"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => {
                      const next = [...otpDigits];
                      next[idx] = e.target.value;
                      setOtpDigits(next);
                    }}
                    className="h-14 rounded-[12px] border-[1.5px] border-[#a8b7cc] text-center text-lg font-bold text-[#10213a] outline-none focus:border-[#1555c7]"
                  />
                ))}
              </div>

              <NoticeBox variant="warning" title="Jangan bagikan kode OTP">
                Kode ini bersifat rahasia dan hanya untuk verifikasi akun Apotek Bersama.
              </NoticeBox>

              <button
                type="button"
                onClick={() => onSuccess(null)}
                className="w-full cursor-pointer rounded-[16px] bg-[#1555c7] py-3.5 text-sm font-bold text-white transition hover:bg-[#1044a3]"
              >
                Verifikasi &amp; Lanjutkan
              </button>
            </div>
          )}

          {mode === 'forgot' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="cursor-pointer rounded-full p-1.5 text-[#10213a] hover:bg-[#f0f4f8]"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <h1 className="text-xl font-bold text-[#10213a]">Atur ulang kata sandi</h1>
              </div>

              <p className="text-[13px] text-[#475569]">
                Masukkan email atau nomor HP terdaftar untuk menerima instruksi pemulihan.
              </p>

              {info && (
                <NoticeBox variant="success" title="Instruksi Terkirim">
                  {info}
                </NoticeBox>
              )}

              <input
                type="text"
                value={forgotInput}
                onChange={(e) => setForgotInput(e.target.value)}
                placeholder="Masukkan email atau nomor HP"
                className="w-full rounded-[14px] border-[1.5px] border-[#a8b7cc] px-4 py-3 text-sm outline-none focus:border-[#1555c7]"
              />

              <button
                type="button"
                onClick={() =>
                  setInfo(
                    `Tautan pemulihan simulasi telah dikirim ke ${forgotInput || 'email Anda'}.`
                  )
                }
                className="w-full cursor-pointer rounded-[16px] bg-[#1555c7] py-3.5 text-sm font-bold text-white transition hover:bg-[#1044a3]"
              >
                Kirim instruksi
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Tombol login cepat buat ngetes akun pelanggan & admin */}
      <div className="mx-auto mt-5 max-w-[440px] rounded-[16px] border border-[#c9ddf7] bg-white p-4 shadow-xs">
        <p className="text-[11px] font-bold uppercase tracking-wide text-[#1555c7]">
          Akun Demo Cepat
        </p>
        <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => handleDemoLogin('justin@email.com', 'pelanggan123')}
            className="cursor-pointer rounded-[12px] bg-[#e5f2ff] px-4 py-2.5 text-left text-xs font-semibold text-[#1555c7] transition hover:bg-[#dceaff]"
          >
            Pelanggan: justin@email.com
          </button>
          <button
            type="button"
            onClick={() => handleDemoLogin('admin@apotekbersama.id', 'admin123')}
            className="cursor-pointer rounded-[12px] bg-[#e6f4ee] px-4 py-2.5 text-left text-xs font-semibold text-[#087a42] transition hover:bg-[#d2ecdf]"
          >
            Admin / Apoteker: admin@apotekbersama.id
          </button>
        </div>
      </div>
    </div>
  );
}
