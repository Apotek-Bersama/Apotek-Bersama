import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';

// Kotak info/peringatan yang bisa dipakai ulang di banyak halaman

const VARIANT_STYLES = {
  info: {
    container: 'bg-[#e5f2ff] border-[#c9ddf7] text-[#10213a]',
    title: 'text-[#1555c7]',
    Icon: Info,
    iconColor: 'text-[#1555c7]',
  },
  warning: {
    container: 'bg-[#fffbeb] border-[#f6d860] text-[#10213a]',
    title: 'text-[#865100]',
    Icon: AlertTriangle,
    iconColor: 'text-[#865100]',
  },
  success: {
    container: 'bg-[#e6f4ee] border-[#b7e4cd] text-[#087a42]',
    title: 'text-[#087a42]',
    Icon: CheckCircle2,
    iconColor: 'text-[#087a42]',
  },
  danger: {
    container: 'bg-[#fff5f5] border-[#fecaca] text-[#b4232b]',
    title: 'text-[#b4232b]',
    Icon: XCircle,
    iconColor: 'text-[#b4232b]',
  },
};

export default function NoticeBox({ variant = 'info', title, children, className = '' }) {
  const style = VARIANT_STYLES[variant] || VARIANT_STYLES.info;
  const Icon = style.Icon;

  return (
    <div className={`rounded-[14px] border p-3.5 ${style.container} ${className}`}>
      <div className="flex items-start gap-2.5">
        <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${style.iconColor}`} />
        <div className="min-w-0 flex-1">
          {title && <p className={`text-[13px] font-bold ${style.title}`}>{title}</p>}
          {children && (
            <div className="mt-0.5 text-[12px] leading-relaxed text-[#475569]">
              {children}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
