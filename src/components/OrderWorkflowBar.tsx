import { NavLink } from 'react-router-dom';

interface OrderWorkflowBarProps {
  orderId: string;
  damagesCount: number;
  progressPct: number;
  authorized: boolean;
}

export function OrderWorkflowBar({
  orderId,
  damagesCount,
  progressPct,
  authorized,
}: OrderWorkflowBarProps) {
  const steps = [
    {
      to: `/inspeccion/${orderId}`,
      label: '1. Inspección',
      icon: 'car_crash',
      badge: `${damagesCount}`,
    },
    {
      to: `/orden/${orderId}`,
      label: '2. Orden',
      icon: 'engineering',
      badge: `${progressPct}%`,
    },
    {
      to: `/presupuesto/${orderId}`,
      label: '3. Presupuesto',
      icon: 'draw',
      badge: authorized ? 'OK' : 'Firma',
    },
    {
      to: `/entrega/${orderId}`,
      label: '4. Entrega',
      icon: 'payments',
      badge: 'Cobro',
    },
  ];

  return (
    <nav
      aria-label="Flujo de la orden de trabajo"
      className="bg-dark-surface-container border-b border-dark-outline-variant"
    >
      <div className="max-w-3xl mx-auto px-page-margin py-gutter-sm grid grid-cols-2 sm:grid-cols-4 gap-gutter-xs">
        {steps.map((step) => (
          <NavLink
            key={step.to}
            to={step.to}
            className={({ isActive }) =>
              `flex items-center justify-between gap-1.5 min-h-11 px-gutter-sm rounded border font-label text-label-sm transition-colors duration-state-change ${
                isActive
                  ? 'bg-dark-surface-container-high border-dark-primary text-dark-on-surface'
                  : 'bg-dark-surface-container-low border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface hover:border-dark-outline'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-1 min-w-0">
                  <span
                    className={`material-symbols-outlined text-[17px] shrink-0 ${
                      isActive ? 'text-accent' : ''
                    }`}
                    aria-hidden="true"
                  >
                    {step.icon}
                  </span>
                  <span className="truncate">{step.label}</span>
                </span>
                <span
                  className={`hidden md:inline-flex px-1.5 py-0.5 rounded-sm font-mono text-[11px] tabular-nums shrink-0 ${
                    isActive
                      ? 'bg-dark-primary text-dark-on-primary'
                      : 'bg-dark-surface-container-highest text-dark-on-surface-variant'
                  }`}
                >
                  {step.badge}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
