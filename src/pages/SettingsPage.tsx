import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  formatUSD,
  formatVES,
  getCurrencySettings,
  saveCurrencySettings,
} from '../services/currency';
import {
  addInventoryCategory,
  addMechanic,
  addServiceCategory,
  addVehicleMake,
  getInventoryCategories,
  getMechanics,
  getServiceCategories,
  getVehicleMakes,
  removeInventoryCategory,
  removeMechanic,
  removeServiceCategory,
  removeVehicleMake,
} from '../services/storage';
import type { MechanicProfile } from '../types/workshop';

const PREVIEW_AMOUNTS = [25, 50, 100];

export function SettingsPage() {
  const initial = getCurrencySettings();
  const [rateInput, setRateInput] = useState<string>(
    initial.exchangeRate ? String(initial.exchangeRate) : ''
  );
  const [showVes, setShowVes] = useState<boolean>(initial.showVes);
  const [ivaPercent, setIvaPercent] = useState<string>(String(Math.round(initial.ivaRate * 100)));
  const [updatedAt, setUpdatedAt] = useState<string | null>(initial.updatedAt);
  const [savedBanner, setSavedBanner] = useState('');
  const [vehicleMakes, setVehicleMakes] = useState<string[]>(() => getVehicleMakes());
  const [newMakeInput, setNewMakeInput] = useState('');
  const [makeFeedback, setMakeFeedback] = useState('');

  const [serviceCategories, setServiceCategories] = useState<string[]>(() =>
    getServiceCategories()
  );
  const [newServiceCatInput, setNewServiceCatInput] = useState('');
  const [serviceCatFeedback, setServiceCatFeedback] = useState('');

  const [inventoryCategories, setInventoryCategories] = useState<string[]>(() =>
    getInventoryCategories()
  );
  const [newInvCatInput, setNewInvCatInput] = useState('');
  const [invCatFeedback, setInvCatFeedback] = useState('');

  const [mechanics, setMechanics] = useState<MechanicProfile[]>(() => getMechanics());
  const [newMechName, setNewMechName] = useState('');
  const [newMechSpecialty, setNewMechSpecialty] = useState('');
  const [mechFeedback, setMechFeedback] = useState('');

  const parsedRate = (() => {
    const normalized = rateInput.replace(',', '.').trim();
    if (!normalized) return null;
    const num = Number(normalized);
    return Number.isFinite(num) && num > 0 ? num : null;
  })();

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const ivaNum = Math.max(0, Math.min(100, Number(ivaPercent) || 0));
    const saved = saveCurrencySettings({
      exchangeRate: parsedRate,
      showVes,
      ivaRate: ivaNum / 100,
    });
    setUpdatedAt(saved.updatedAt);
    setSavedBanner(
      saved.exchangeRate
        ? `Tasa oficial guardada: Bs. ${saved.exchangeRate.toLocaleString('es-VE', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 4,
          })} / USD.`
        : 'Configuración guardada en modo solo USD (sin mostrar Bolívares).'
    );
  };

  const handleClearRate = () => {
    const ivaNum = Math.max(0, Math.min(100, Number(ivaPercent) || 0));
    setRateInput('');
    const saved = saveCurrencySettings({
      exchangeRate: null,
      showVes,
      ivaRate: ivaNum / 100,
    });
    setUpdatedAt(saved.updatedAt);
    setSavedBanner('Tasa eliminada. La aplicación mostrará únicamente precios en USD.');
  };

  const handleAddMake = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newMakeInput.trim();
    if (!cleaned) return;
    if (vehicleMakes.some((m) => m.toLowerCase() === cleaned.toLowerCase())) {
      setMakeFeedback(`La marca "${cleaned}" ya está en la lista.`);
      return;
    }
    const updated = addVehicleMake(cleaned);
    setVehicleMakes(updated);
    setNewMakeInput('');
    setMakeFeedback(`Marca "${cleaned}" agregada al selector de vehículos.`);
  };

  const handleRemoveMake = (make: string) => {
    const updated = removeVehicleMake(make);
    setVehicleMakes(updated);
    setMakeFeedback('');
  };

  const handleAddServiceCat = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newServiceCatInput.trim();
    if (!cleaned) return;
    if (serviceCategories.some((c) => c.toLowerCase() === cleaned.toLowerCase())) {
      setServiceCatFeedback(`La categoría "${cleaned}" ya existe.`);
      return;
    }
    setServiceCategories(addServiceCategory(cleaned));
    setNewServiceCatInput('');
    setServiceCatFeedback(`Categoría "${cleaned}" agregada al catálogo de servicios.`);
  };

  const handleRemoveServiceCat = (cat: string) => {
    setServiceCategories(removeServiceCategory(cat));
    setServiceCatFeedback('');
  };

  const handleAddInvCat = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newInvCatInput.trim();
    if (!cleaned) return;
    if (inventoryCategories.some((c) => c.toLowerCase() === cleaned.toLowerCase())) {
      setInvCatFeedback(`La categoría "${cleaned}" ya existe.`);
      return;
    }
    setInventoryCategories(addInventoryCategory(cleaned));
    setNewInvCatInput('');
    setInvCatFeedback(`Categoría "${cleaned}" agregada al inventario.`);
  };

  const handleRemoveInvCat = (cat: string) => {
    setInventoryCategories(removeInventoryCategory(cat));
    setInvCatFeedback('');
  };

  const handleAddMechanic = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = newMechName.trim();
    if (!cleanedName) return;
    if (mechanics.some((m) => m.name.toLowerCase() === cleanedName.toLowerCase())) {
      setMechFeedback(`El mecánico "${cleanedName}" ya está registrado.`);
      return;
    }
    setMechanics(
      addMechanic({
        name: cleanedName,
        specialty: newMechSpecialty.trim() || 'Mecánica General',
      })
    );
    setNewMechName('');
    setNewMechSpecialty('');
    setMechFeedback(`Mecánico "${cleanedName}" agregado al equipo del taller.`);
  };

  const handleRemoveMechanic = (id: string) => {
    setMechanics(removeMechanic(id));
    setMechFeedback('');
  };

  const formattedUpdatedAt = updatedAt
    ? new Intl.DateTimeFormat('es-VE', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(updatedAt))
    : null;

  return (
    <div className="min-h-full flex flex-col bg-dark-surface">
      {/* Contextual Header */}
      <header className="sticky top-0 z-10 bg-dark-surface-container-low border-b border-dark-outline-variant">
        <div className="max-w-3xl mx-auto px-page-margin py-gutter-md flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <Link
              to="/dashboard"
              aria-label="Volver al panel de control"
              className="inline-flex items-center justify-center w-12 h-12 rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:border-dark-primary transition-colors shrink-0"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                arrow_back
              </span>
            </Link>
            <div className="flex flex-col">
              <h1 className="font-title text-title-lg text-dark-on-surface leading-none">
                Configuración del Sistema
              </h1>
              <span className="font-label text-label-sm text-dark-on-surface-variant mt-1">
                Moneda principal USD, tasa oficial en Bolívares e IVA
              </span>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono text-label-sm tabular-nums shrink-0 ${
              parsedRate && showVes
                ? 'bg-success/15 text-success'
                : 'bg-dark-surface-container-high text-dark-on-surface-variant border border-dark-outline-variant'
            }`}
          >
            {parsedRate && showVes ? `1$ = Bs. ${parsedRate}` : 'Solo USD'}
          </span>
        </div>
      </header>

      {/* Main Settings Form */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
        {savedBanner && (
          <div
            role="status"
            className="rounded-md bg-success/15 border border-success p-gutter-md flex items-center gap-gutter-sm"
          >
            <span className="material-symbols-outlined text-success shrink-0" aria-hidden="true">
              check_circle
            </span>
            <span className="font-label text-label-md text-dark-on-surface">{savedBanner}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="flex flex-col gap-gutter-lg">
          {/* Exchange Rate Card */}
          <section className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-accent" aria-hidden="true">
                  currency_exchange
                </span>
                <h2 className="font-headline text-headline-md text-dark-on-surface">
                  Tasa de cambio oficial (BCV)
                </h2>
              </div>
              {formattedUpdatedAt && (
                <span className="font-label text-label-sm text-dark-on-surface-variant tabular-nums">
                  Actualizada: {formattedUpdatedAt}
                </span>
              )}
            </div>

            <p className="font-body text-body-md text-dark-on-surface-variant">
              Todos los precios base del taller se gestionan en{' '}
              <strong className="text-dark-on-surface">Dólares Americanos (USD)</strong>. Al
              ingresar la tasa oficial del día en Bolívares, el sistema calculará y mostrará
              automáticamente el equivalente en <strong className="text-dark-on-surface">Bs.</strong>{' '}
              en presupuestos, servicios, inventario, cobros y reportes.
            </p>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="exchange-rate-input"
                className="font-label text-label-md text-dark-on-surface"
              >
                Tasa del día (Bolívares por $1.00 USD)
              </label>
              <div className="flex flex-col sm:flex-row items-stretch gap-gutter-sm">
                <div className="flex-1 flex items-center gap-gutter-sm min-h-14 px-gutter-md rounded-md bg-dark-surface-container-low border-2 border-dark-outline-variant focus-within:border-dark-primary focus-within:ring-2 focus-within:ring-dark-primary/30 transition-colors">
                  <span className="font-mono text-mono-md text-accent shrink-0">Bs.</span>
                  <input
                    id="exchange-rate-input"
                    type="text"
                    inputMode="decimal"
                    value={rateInput}
                    onChange={(e) => {
                      setRateInput(e.target.value);
                      setSavedBanner('');
                    }}
                    placeholder="Ej. 54.25 (vacío = ocultar Bs.)"
                    className="w-full bg-transparent border-none font-mono text-mono-lg text-dark-on-surface placeholder:text-dark-outline tabular-nums focus:outline-none p-0"
                  />
                  <span className="font-label text-label-sm text-dark-on-surface-variant shrink-0">
                    / $1 USD
                  </span>
                </div>

                {rateInput && (
                  <button
                    type="button"
                    onClick={handleClearRate}
                    className="inline-flex items-center justify-center gap-gutter-xs min-h-14 px-gutter-md rounded-md bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-error hover:border-dark-error font-label text-label-md transition-colors shrink-0"
                  >
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      delete_outline
                    </span>
                    <span>Quitar tasa</span>
                  </button>
                )}
              </div>
            </div>

            {/* Toggle to show/hide Bs. */}
            <div className="flex items-center justify-between gap-gutter-md rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-gutter-md">
              <div className="flex flex-col">
                <span className="font-label text-label-md text-dark-on-surface">
                  Mostrar montos en Bolívares en paralelo
                </span>
                <span className="font-body text-body-md text-dark-on-surface-variant">
                  Solo se muestran cuando existe una tasa mayor a 0 configurada.
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={showVes}
                onClick={() => {
                  setShowVes((v) => !v);
                  setSavedBanner('');
                }}
                className={`relative inline-flex items-center w-16 h-9 rounded-full p-1 transition-colors duration-state-change cursor-pointer shrink-0 ${
                  showVes
                    ? 'bg-dark-primary'
                    : 'bg-dark-surface-container-highest border border-dark-outline-variant'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-full transition-transform duration-state-change ${
                    showVes
                      ? 'bg-dark-on-surface translate-x-7'
                      : 'bg-dark-on-surface-variant translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Live Conversion Preview */}
            {parsedRate && showVes ? (
              <div className="rounded-md bg-dark-surface-container-high border border-dark-primary/60 p-gutter-md flex flex-col gap-gutter-sm">
                <span className="font-label text-label-sm text-accent">
                  Vista previa de conversión en vivo
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
                  {PREVIEW_AMOUNTS.map((usd) => (
                    <div
                      key={usd}
                      className="rounded bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md py-gutter-sm flex flex-col"
                    >
                      <span className="font-mono text-mono-md text-dark-on-surface tabular-nums">
                        {formatUSD(usd)} USD
                      </span>
                      <span className="font-mono text-[13px] text-dark-on-surface-variant tabular-nums">
                        {formatVES(usd, parsedRate)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-md bg-dark-surface-container-low border border-dashed border-dark-outline-variant p-gutter-md font-body text-body-md text-dark-on-surface-variant">
                Sin tasa activa: la aplicación mostrará únicamente montos en{' '}
                <strong className="text-dark-on-surface">USD ($)</strong> hasta que ingreses una
                tasa oficial.
              </div>
            )}
          </section>

          {/* Tax / IVA Card */}
          <section className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-accent" aria-hidden="true">
                percent
              </span>
              <h2 className="font-headline text-headline-md text-dark-on-surface">
                Impuestos (IVA)
              </h2>
            </div>

            <div className="flex flex-col gap-gutter-xs max-w-xs">
              <label
                htmlFor="iva-percent-input"
                className="font-label text-label-md text-dark-on-surface"
              >
                Porcentaje de IVA aplicado en presupuestos
              </label>
              <div className="flex items-center gap-gutter-sm min-h-12 px-gutter-md rounded-md bg-dark-surface-container-low border border-dark-outline-variant focus-within:border-dark-primary">
                <input
                  id="iva-percent-input"
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={ivaPercent}
                  onChange={(e) => {
                    setIvaPercent(e.target.value);
                    setSavedBanner('');
                  }}
                  className="w-full bg-transparent border-none font-mono text-mono-lg text-dark-on-surface tabular-nums focus:outline-none p-0"
                />
                <span className="font-label text-label-md text-dark-on-surface-variant">%</span>
              </div>
            </div>
          </section>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-14 px-gutter-lg rounded bg-dark-primary text-dark-on-primary font-label text-label-lg hover:bg-accent/90 active:scale-[0.99] transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              save
            </span>
            <span>Guardar configuración de moneda</span>
          </button>
        </form>

        {/* Vehicle Makes Management Card */}
        <section className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-accent" aria-hidden="true">
                directions_car
              </span>
              <h2 className="font-headline text-headline-md text-dark-on-surface">
                Marcas de vehículos
              </h2>
            </div>
            <span className="font-label text-label-sm text-dark-on-surface-variant tabular-nums">
              {vehicleMakes.length} marcas activas
            </span>
          </div>

          <p className="font-body text-body-md text-dark-on-surface-variant">
            Agrega marcas adicionales para que aparezcan disponibles en el selector al registrar un
            vehículo nuevo.
          </p>

          <form onSubmit={handleAddMake} className="flex flex-col sm:flex-row items-stretch gap-gutter-sm">
            <input
              type="text"
              value={newMakeInput}
              onChange={(e) => {
                setNewMakeInput(e.target.value);
                setMakeFeedback('');
              }}
              placeholder="Ej. Mitsubishi, Jeep, Suzuki, Chery..."
              aria-label="Nueva marca de vehículo"
              className="flex-1 min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-body text-body-lg text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-dark-primary focus:ring-2 focus:ring-dark-primary/30"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-gutter-xs min-h-12 px-gutter-lg rounded bg-dark-surface-container-high border border-dark-outline-variant hover:border-dark-primary text-dark-on-surface font-label text-label-md transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-accent" aria-hidden="true">
                add
              </span>
              <span>Agregar marca</span>
            </button>
          </form>

          {makeFeedback && (
            <p className="font-label text-label-sm text-success">{makeFeedback}</p>
          )}

          <div className="flex flex-wrap gap-gutter-xs pt-gutter-xs">
            {vehicleMakes.map((make) => (
              <span
                key={make}
                className="inline-flex items-center gap-1.5 pl-gutter-md pr-2 py-1.5 rounded-full bg-dark-surface-container-low border border-dark-outline-variant font-label text-label-sm text-dark-on-surface"
              >
                <span>{make}</span>
                {vehicleMakes.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveMake(make)}
                    aria-label={`Eliminar marca ${make}`}
                    className="inline-flex items-center justify-center w-5 h-5 rounded-full text-dark-on-surface-variant hover:text-dark-error hover:bg-dark-surface-container-high transition-colors"
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                )}
              </span>
            ))}
          </div>
        </section>

        {/* Service Categories Management Card */}
        <section className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-accent" aria-hidden="true">
                build_circle
              </span>
              <h2 className="font-headline text-headline-md text-dark-on-surface">
                Categorías de servicios
              </h2>
            </div>
            <span className="font-label text-label-sm text-dark-on-surface-variant tabular-nums">
              {serviceCategories.length} categorías
            </span>
          </div>

          <p className="font-body text-body-md text-dark-on-surface-variant">
            Administra las categorías disponibles para organizar y filtrar los servicios del taller.
          </p>

          <form
            onSubmit={handleAddServiceCat}
            className="flex flex-col sm:flex-row items-stretch gap-gutter-sm"
          >
            <input
              type="text"
              value={newServiceCatInput}
              onChange={(e) => {
                setNewServiceCatInput(e.target.value);
                setServiceCatFeedback('');
              }}
              placeholder="Ej. Latonería y Pintura, Aire Acondicionado, Lavado..."
              aria-label="Nueva categoría de servicio"
              className="flex-1 min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-body text-body-lg text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-dark-primary focus:ring-2 focus:ring-dark-primary/30"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-gutter-xs min-h-12 px-gutter-lg rounded bg-dark-surface-container-high border border-dark-outline-variant hover:border-dark-primary text-dark-on-surface font-label text-label-md transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-accent" aria-hidden="true">
                add
              </span>
              <span>Agregar categoría</span>
            </button>
          </form>

          {serviceCatFeedback && (
            <p className="font-label text-label-sm text-success">{serviceCatFeedback}</p>
          )}

          <div className="flex flex-wrap gap-gutter-xs pt-gutter-xs">
            {serviceCategories.map((cat) => (
              <span
                key={cat}
                className="inline-flex items-center gap-1.5 pl-gutter-md pr-2 py-1.5 rounded-full bg-dark-surface-container-low border border-dark-outline-variant font-label text-label-sm text-dark-on-surface"
              >
                <span>{cat}</span>
                {serviceCategories.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveServiceCat(cat)}
                    aria-label={`Eliminar categoría ${cat}`}
                    className="inline-flex items-center justify-center w-5 h-5 rounded-full text-dark-on-surface-variant hover:text-dark-error hover:bg-dark-surface-container-high transition-colors"
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                )}
              </span>
            ))}
          </div>
        </section>

        {/* Inventory Categories Management Card */}
        <section className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-accent" aria-hidden="true">
                inventory_2
              </span>
              <h2 className="font-headline text-headline-md text-dark-on-surface">
                Categorías de inventario
              </h2>
            </div>
            <span className="font-label text-label-sm text-dark-on-surface-variant tabular-nums">
              {inventoryCategories.length} categorías
            </span>
          </div>

          <p className="font-body text-body-md text-dark-on-surface-variant">
            Administra las categorías disponibles para clasificar repuestos y materiales en almacén.
          </p>

          <form
            onSubmit={handleAddInvCat}
            className="flex flex-col sm:flex-row items-stretch gap-gutter-sm"
          >
            <input
              type="text"
              value={newInvCatInput}
              onChange={(e) => {
                setNewInvCatInput(e.target.value);
                setInvCatFeedback('');
              }}
              placeholder="Ej. Correas, Motor, Transmisión, Químicos..."
              aria-label="Nueva categoría de inventario"
              className="flex-1 min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-body text-body-lg text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-dark-primary focus:ring-2 focus:ring-dark-primary/30"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-gutter-xs min-h-12 px-gutter-lg rounded bg-dark-surface-container-high border border-dark-outline-variant hover:border-dark-primary text-dark-on-surface font-label text-label-md transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-accent" aria-hidden="true">
                add
              </span>
              <span>Agregar categoría</span>
            </button>
          </form>

          {invCatFeedback && (
            <p className="font-label text-label-sm text-success">{invCatFeedback}</p>
          )}

          <div className="flex flex-wrap gap-gutter-xs pt-gutter-xs">
            {inventoryCategories.map((cat) => (
              <span
                key={cat}
                className="inline-flex items-center gap-1.5 pl-gutter-md pr-2 py-1.5 rounded-full bg-dark-surface-container-low border border-dark-outline-variant font-label text-label-sm text-dark-on-surface"
              >
                <span>{cat}</span>
                {inventoryCategories.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveInvCat(cat)}
                    aria-label={`Eliminar categoría ${cat}`}
                    className="inline-flex items-center justify-center w-5 h-5 rounded-full text-dark-on-surface-variant hover:text-dark-error hover:bg-dark-surface-container-high transition-colors"
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                )}
              </span>
            ))}
          </div>
        </section>

        {/* Mechanics Team Management Card */}
        <section className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-accent" aria-hidden="true">
                engineering
              </span>
              <h2 className="font-headline text-headline-md text-dark-on-surface">
                Mecánicos del taller
              </h2>
            </div>
            <span className="font-label text-label-sm text-dark-on-surface-variant tabular-nums">
              {mechanics.length} {mechanics.length === 1 ? 'técnico' : 'técnicos'}
            </span>
          </div>

          <p className="font-body text-body-md text-dark-on-surface-variant">
            Administra los técnicos disponibles para asignar en las órdenes de trabajo y medir su
            productividad en reportes.
          </p>

          <form
            onSubmit={handleAddMechanic}
            className="grid grid-cols-1 sm:grid-cols-12 gap-gutter-sm"
          >
            <input
              type="text"
              required
              value={newMechName}
              onChange={(e) => {
                setNewMechName(e.target.value);
                setMechFeedback('');
              }}
              placeholder="Nombre completo (Ej. Carlos Pérez)"
              aria-label="Nombre del mecánico"
              className="sm:col-span-5 min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-body text-body-md text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-dark-primary"
            />
            <input
              type="text"
              value={newMechSpecialty}
              onChange={(e) => {
                setNewMechSpecialty(e.target.value);
                setMechFeedback('');
              }}
              placeholder="Especialidad (Ej. Frenos y Suspensión)"
              aria-label="Especialidad del mecánico"
              className="sm:col-span-4 min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-body text-body-md text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-dark-primary"
            />
            <button
              type="submit"
              className="sm:col-span-3 inline-flex items-center justify-center gap-gutter-xs min-h-12 px-gutter-md rounded bg-dark-surface-container-high border border-dark-outline-variant hover:border-dark-primary text-dark-on-surface font-label text-label-md transition-colors"
            >
              <span className="material-symbols-outlined text-accent" aria-hidden="true">
                person_add
              </span>
              <span>Agregar</span>
            </button>
          </form>

          {mechFeedback && (
            <p className="font-label text-label-sm text-success">{mechFeedback}</p>
          )}

          {mechanics.length === 0 ? (
            <div className="rounded-md bg-dark-surface-container-low border border-dashed border-dark-outline-variant p-gutter-md font-body text-body-md text-dark-on-surface-variant">
              Aún no hay mecánicos registrados. Agrega tu primer técnico arriba para poder
              asignarlo en las órdenes de trabajo.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm pt-gutter-xs">
              {mechanics.map((mech) => (
                <div
                  key={mech.id}
                  className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-gutter-sm flex items-center justify-between gap-gutter-sm"
                >
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    <span className="w-9 h-9 rounded-full bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center font-title text-label-sm text-accent shrink-0">
                      {mech.initials}
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span className="font-label text-label-md text-dark-on-surface truncate">
                        {mech.name}
                      </span>
                      <span className="font-label text-label-sm text-dark-on-surface-variant truncate">
                        {mech.specialty}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveMechanic(mech.id)}
                    aria-label={`Eliminar mecánico ${mech.name}`}
                    className="inline-flex items-center justify-center w-9 h-9 rounded bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-error hover:border-dark-error transition-colors shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      delete
                    </span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
