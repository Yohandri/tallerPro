import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { hasActiveVesRate, useCurrencySettings } from '../services/currency';
import type { LocalUser } from '../types/auth';
import { BrandLogo } from './BrandLogo';

interface LayoutProps {
  currentUser: LocalUser;
  onLogout: () => void;
}

interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  icon: string;
  soon?: boolean;
}

const PRIMARY_NAV_ITEMS: NavItem[] = [
  {
    to: '/dashboard',
    label: 'Dashboard Operativo',
    shortLabel: 'Tablero',
    icon: 'dashboard',
  },
  {
    to: '/recepcion',
    label: 'Recepción y Búsqueda',
    shortLabel: 'Recepción',
    icon: 'directions_car',
  },
  {
    to: '/servicios',
    label: 'Catálogo de Servicios',
    shortLabel: 'Servicios',
    icon: 'build_circle',
  },
  {
    to: '/inventario',
    label: 'Inventario Repuestos',
    shortLabel: 'Inventario',
    icon: 'inventory_2',
  },
  {
    to: '/reportes',
    label: 'Reportes y Rentabilidad',
    shortLabel: 'Reportes',
    icon: 'bar_chart',
  },
  {
    to: '/configuracion',
    label: 'Configuración',
    shortLabel: 'Config.',
    icon: 'settings',
  },
];

export function Layout({ currentUser, onLogout }: LayoutProps) {
  const { pathname } = useLocation();
  const [isOnline, setIsOnline] = useState<boolean>(() => navigator.onLine);
  const currency = useCurrencySettings();
  const hasRate = hasActiveVesRate(currency) && currency.exchangeRate !== null;

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0 });
  }, [pathname]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <div className="min-h-screen bg-dark-surface text-dark-on-surface flex flex-col md:flex-row">
      {/* Desktop & Tablet Sidebar */}
      <aside
        aria-label="Navegación principal del taller"
        className="hidden md:flex md:flex-col md:w-56 lg:w-68 shrink-0 bg-dark-surface-container-low border-r border-dark-outline-variant md:sticky md:top-0 md:h-screen"
      >
        <div className="px-gutter-lg py-gutter-md border-b border-dark-outline-variant flex items-center justify-between">
          <NavLink
            to="/dashboard"
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary rounded"
          >
            <BrandLogo subtitle="Gestión de taller" />
          </NavLink>
        </div>

        <nav className="flex-1 px-gutter-md py-gutter-lg flex flex-col gap-gutter-sm overflow-y-auto">
          <span className="px-gutter-sm font-label text-label-sm text-dark-outline uppercase tracking-wider">
            Operación
          </span>

          {PRIMARY_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center justify-between gap-gutter-sm min-h-12 px-gutter-md rounded-md font-label text-label-md transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary ${
                  isActive
                    ? 'bg-dark-surface-container-high text-dark-on-surface border border-dark-primary'
                    : 'bg-transparent text-dark-on-surface-variant border border-transparent hover:bg-dark-surface-container hover:text-dark-on-surface'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-gutter-sm min-w-0">
                    <span
                      className={`material-symbols-outlined shrink-0 ${
                        isActive ? 'text-accent' : 'text-dark-on-surface-variant'
                      }`}
                      aria-hidden="true"
                    >
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.soon && (
                    <span className="px-1.5 py-0.5 rounded-sm bg-dark-surface-container-highest text-dark-outline font-label text-[11px] shrink-0">
                      Pronto
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Footer status + Rate shortcut + Chief profile */}
        <div className="p-gutter-md border-t border-dark-outline-variant flex flex-col gap-gutter-sm">
          <NavLink
            to="/configuracion"
            className="inline-flex items-center justify-between gap-gutter-sm px-gutter-md py-2 rounded-md bg-dark-surface-container border border-dark-outline-variant hover:border-dark-primary transition-colors"
          >
            <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-dark-on-surface-variant">
              <span className="material-symbols-outlined text-[16px] text-accent" aria-hidden="true">
                currency_exchange
              </span>
              <span>Tasa BCV</span>
            </span>
            <span className="font-mono text-label-sm text-dark-on-surface tabular-nums">
              {hasRate && currency.exchangeRate
                ? `Bs. ${currency.exchangeRate.toLocaleString('es-VE', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}`
                : 'Solo USD'}
            </span>
          </NavLink>

          <div
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-full bg-dark-surface-container border border-dark-outline-variant"
          >
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                isOnline ? 'bg-success' : 'bg-warning'
              }`}
              aria-hidden="true"
            />
            <span className="font-label text-label-sm text-dark-on-surface truncate">
              {isOnline ? 'En línea · Sincronizado' : 'Modo offline · Local'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-gutter-sm px-gutter-xs">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <div className="w-10 h-10 rounded-full bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center font-title text-label-md text-accent shrink-0">
                {currentUser.initials}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-label text-label-md text-dark-on-surface leading-tight truncate">
                  {currentUser.fullName}
                </span>
                <span className="font-label text-label-sm text-dark-on-surface-variant truncate">
                  {currentUser.role}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onLogout}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="inline-flex items-center justify-center w-10 h-10 rounded bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-error hover:border-dark-error transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                logout
              </span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-20 bg-dark-surface-container-low border-b border-dark-outline-variant">
        <div className="px-page-margin py-2 flex items-center justify-between gap-gutter-sm">
          <NavLink
            to="/dashboard"
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary rounded"
          >
            <BrandLogo subtitle="Piso de taller" />
          </NavLink>

          <div className="flex items-center gap-gutter-xs shrink-0">
            <div
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-dark-surface-container border border-dark-outline-variant shrink-0"
            >
              <span
                className={`w-2 h-2 rounded-full ${isOnline ? 'bg-success' : 'bg-warning'}`}
                aria-hidden="true"
              />
              <span className="font-label text-label-sm text-dark-on-surface">
                {isOnline ? 'En línea' : 'Offline'}
              </span>
            </div>

            <button
              type="button"
              onClick={onLogout}
              title={`Cerrar sesión (${currentUser.fullName})`}
              aria-label="Cerrar sesión"
              className="inline-flex items-center justify-center w-9 h-9 rounded bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-error hover:border-dark-error transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                logout
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col pb-16 md:pb-0">
        <Outlet />
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-dark-surface-container-low border-t border-dark-outline-variant"
      >
        <div className="grid grid-cols-6 h-14">
          {PRIMARY_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 px-0.5 transition-colors duration-state-change ${
                  isActive ? 'text-accent' : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`material-symbols-outlined text-[20px] ${
                      isActive ? 'text-accent' : ''
                    }`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span className="font-label text-[10px] leading-tight truncate max-w-full">
                    {item.shortLabel}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
