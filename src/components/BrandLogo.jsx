// Logo Apotek Bersama (palang biru-hijau dengan daun di tengah)

export function BrandMark({ className = 'h-10 w-10' }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Lengan atas & kiri (biru) */}
      <path
        d="M23 11C23 7.686 25.686 5 29 5H35C38.314 5 41 7.686 41 11V22.5C33.5 24 27 30 24.5 39H11C7.686 39 5 36.314 5 33V27C5 23.686 7.686 21 11 21H23V11Z"
        fill="#1555C7"
      />
      {/* Lengan kanan & bawah (hijau) */}
      <path
        d="M41 25H53C56.314 25 59 27.686 59 31V37C59 40.314 56.314 43 53 43H41V53C41 56.314 38.314 59 35 59H29C25.686 59 23 56.314 23 53V41.5C30.5 40 37 34 39.5 25H41Z"
        fill="#26A657"
      />
      {/* Daun putih di tengah */}
      <path
        d="M21.5 43.5C22.5 31 30.5 23.5 43.5 21.5C41.5 34.5 34 42.5 21.5 43.5Z"
        fill="#FFFFFF"
      />
      {/* Garis tulang daun */}
      <path
        d="M22 43C26.5 36.5 32.5 30.5 41 23.5"
        stroke="#26A657"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function BrandLogo({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <BrandMark className="h-10 w-10 shrink-0" />
      {compact ? (
        <div className="leading-tight">
          <span className="block text-[15px] font-bold text-[#1555c7]">Apotek</span>
          <span className="block text-[15px] font-bold text-[#26a657]">Bersama</span>
        </div>
      ) : (
        <span className="text-[20px] font-bold tracking-tight text-[#1555c7]">
          Apotek <span className="text-[#26a657]">Bersama</span>
        </span>
      )}
    </div>
  );
}
