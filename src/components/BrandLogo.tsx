interface BrandLogoProps {
  subtitle?: string;
}

export function BrandLogo({ subtitle = 'Control operativo' }: BrandLogoProps) {
  return (
    <div className="flex items-center gap-gutter-sm shrink-0">
      <div className="w-10 h-10 rounded bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center shrink-0">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 2L20.66 7V17L12 22L3.34 17V7L12 2Z"
            stroke="#FF6B1A"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M14.7 8.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l1.1-1.1a4 4 0 0 1-5.3 5.3l-4.6 4.6a1.4 1.4 0 0 1-2-2l4.6-4.6a4 4 0 0 1 5.3-5.3l-1.1 1.1z"
            fill="#FFFFFF"
          />
        </svg>
      </div>
      <div className="flex flex-col">
        <span className="font-title text-title-lg text-dark-on-surface leading-none">
          TallerPro
        </span>
        <span className="font-label text-label-sm text-dark-on-surface-variant">{subtitle}</span>
      </div>
    </div>
  );
}
