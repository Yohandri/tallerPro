interface BrandLogoProps {
  subtitle?: string;
}

export function BrandLogo({ subtitle = 'Control operativo' }: BrandLogoProps) {
  const iconSrc = `${import.meta.env.BASE_URL}icons/pwa-192x192.png`;

  return (
    <div className="flex items-center gap-gutter-sm shrink-0">
      <div className="w-8 h-8 md:w-10 md:h-10 rounded overflow-hidden border border-dark-outline-variant bg-dark-surface-container-high shrink-0">
        <img
          src={iconSrc}
          alt="TallerPro"
          className="w-full h-full object-cover"
          width={40}
          height={40}
        />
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
