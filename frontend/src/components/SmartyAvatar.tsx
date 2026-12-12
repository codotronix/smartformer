interface SmartyAvatarProps {
  className?: string;
}

export function SmartyAvatar({ className = 'h-8 w-8' }: SmartyAvatarProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <line
        x1="32"
        y1="6"
        x2="32"
        y2="15"
        stroke="#2563EB"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="32" cy="6" r="4" fill="#F59E0B" />
      <rect x="8" y="14" width="48" height="42" rx="14" fill="#2563EB" />
      <rect x="3" y="28" width="5" height="14" rx="2.5" fill="#1D4ED8" />
      <rect x="56" y="28" width="5" height="14" rx="2.5" fill="#1D4ED8" />
      <rect x="14" y="22" width="36" height="24" rx="8" fill="#0F172A" />
      <circle cx="25" cy="32" r="3.8" fill="#38BDF8" />
      <circle cx="39" cy="32" r="3.8" fill="#38BDF8" />
      <circle cx="26.2" cy="30.8" r="1.2" fill="#FFFFFF" />
      <circle cx="40.2" cy="30.8" r="1.2" fill="#FFFFFF" />
      <path
        d="M26 39.5C28 41.8 36 41.8 38 39.5"
        stroke="#38BDF8"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
