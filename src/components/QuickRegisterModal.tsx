import { useEffect, useState } from 'react';
import { useModalBackHandler } from '../hooks/useModalBackHandler';
import { getVehicleMakes } from '../services/storage';
import type { EngineType, ServiceItem, VehicleRecord } from '../types/workshop';
import { DualPrice } from './DualPrice';

const DRAFT_KEY = 'tallerpro_quick_register_draft_v1';

interface QuickRegisterDraft {
  ownerName: string;
  ownerPhone: string;
  ownerEmail: string;
  plate: string;
  mileage: string;
  make: string;
  model: string;
  year: string;
  color: string;
  engineType: EngineType;
  selectedServiceIds: string[];
  notes: string;
}

function loadDraft(): Partial<QuickRegisterDraft> {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<QuickRegisterDraft>;
  } catch {
    return {};
  }
}

function clearDraft(): void {
  try {
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Ignore storage errors
  }
}

interface QuickRegisterModalProps {
  initialPlate?: string;
  activeServices: ServiceItem[];
  onClose: () => void;
  onSubmit: (payload: {
    vehicle: Omit<VehicleRecord, 'id' | 'history'>;
    selectedServiceIds: string[];
    notes: string;
  }) => void;
}

const ENGINES: EngineType[] = ['Gasolina', 'Diésel', 'Híbrido', 'Eléctrico'];

export function QuickRegisterModal({
  initialPlate = '',
  activeServices,
  onClose,
  onSubmit,
}: QuickRegisterModalProps) {
  useModalBackHandler(onClose);

  const [makes] = useState<string[]>(() => getVehicleMakes());
  const [initialDraft] = useState<Partial<QuickRegisterDraft>>(() => loadDraft());

  const [ownerName, setOwnerName] = useState(() => initialDraft.ownerName ?? '');
  const [ownerPhone, setOwnerPhone] = useState(() => initialDraft.ownerPhone ?? '');
  const [ownerEmail, setOwnerEmail] = useState(() => initialDraft.ownerEmail ?? '');
  const [waVerified, setWaVerified] = useState(false);

  const [plate, setPlate] = useState(
    () => (initialPlate ? initialPlate.toUpperCase() : initialDraft.plate ?? '')
  );
  const [mileage, setMileage] = useState(() => initialDraft.mileage ?? '');
  const [make, setMake] = useState(() =>
    initialDraft.make && makes.includes(initialDraft.make)
      ? initialDraft.make
      : makes[0] ?? 'Toyota'
  );
  const [model, setModel] = useState(() => initialDraft.model ?? '');
  const [year, setYear] = useState(() => initialDraft.year ?? String(new Date().getFullYear()));
  const [color, setColor] = useState(() => initialDraft.color ?? '');
  const [engineType, setEngineType] = useState<EngineType>(
    () => initialDraft.engineType ?? 'Gasolina'
  );

  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>(() => {
    const activeIds = new Set(activeServices.map((s) => s.id));
    if (Array.isArray(initialDraft.selectedServiceIds)) {
      return initialDraft.selectedServiceIds.filter((id) => activeIds.has(id));
    }
    return activeServices.slice(0, 1).map((s) => s.id);
  });
  const [notes, setNotes] = useState(() => initialDraft.notes ?? '');
  const [error, setError] = useState('');

  // Auto-save draft to localStorage as the user types
  useEffect(() => {
    const draft: QuickRegisterDraft = {
      ownerName,
      ownerPhone,
      ownerEmail,
      plate,
      mileage,
      make,
      model,
      year,
      color,
      engineType,
      selectedServiceIds,
      notes,
    };
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    ownerName,
    ownerPhone,
    ownerEmail,
    plate,
    mileage,
    make,
    model,
    year,
    color,
    engineType,
    selectedServiceIds,
    notes,
  ]);

  const hasDraftData = Boolean(
    ownerName.trim() ||
      ownerPhone.trim() ||
      ownerEmail.trim() ||
      plate.trim() ||
      mileage.trim() ||
      model.trim() ||
      color.trim() ||
      notes.trim()
  );

  const handleResetDraft = () => {
    clearDraft();
    setOwnerName('');
    setOwnerPhone('');
    setOwnerEmail('');
    setWaVerified(false);
    setPlate(initialPlate.toUpperCase());
    setMileage('');
    setMake(makes[0] ?? 'Toyota');
    setModel('');
    setYear(String(new Date().getFullYear()));
    setColor('');
    setEngineType('Gasolina');
    setSelectedServiceIds(activeServices.slice(0, 1).map((s) => s.id));
    setNotes('');
    setError('');
  };

  const toggleService = (id: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleVerifyWhatsApp = () => {
    const rawDigits = ownerPhone.replace(/\D/g, '');
    if (rawDigits.length < 10) {
      setError('Ingresa un número de teléfono válido (mínimo 10 dígitos) para verificar WhatsApp.');
      return;
    }

    // Normalize Venezuelan local mobile format (e.g. 04141234567 -> 584141234567)
    const normalizedDigits =
      rawDigits.length === 11 && rawDigits.startsWith('04')
        ? `58${rawDigits.slice(1)}`
        : rawDigits;

    const greeting = ownerName.trim()
      ? `Hola ${ownerName.trim()}, confirmamos su contacto en TallerPro para el seguimiento de su vehículo.`
      : 'Hola, confirmamos su número de WhatsApp para el seguimiento de su vehículo en TallerPro.';

    const waUrl = `https://wa.me/${normalizedDigits}?text=${encodeURIComponent(greeting)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    setError('');
    setWaVerified(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerName.trim() || !plate.trim() || !model.trim()) {
      setError('Completa al menos el nombre del cliente, la placa y el modelo del vehículo.');
      return;
    }

    const parsedYear = Number(year);
    const validYear =
      Number.isFinite(parsedYear) && parsedYear >= 1900 && parsedYear <= 2099
        ? Math.round(parsedYear)
        : new Date().getFullYear();

    clearDraft();
    onSubmit({
      vehicle: {
        plate: plate.trim().toUpperCase(),
        make,
        model: model.trim(),
        year: validYear,
        color: color.trim() || 'No especificado',
        bodyType: 'Vehículo particular',
        engineType,
        mileage: Number(mileage) || 0,
        ownerName: ownerName.trim(),
        ownerPhone: ownerPhone.trim() || 'Sin teléfono',
        ownerEmail: ownerEmail.trim() || undefined,
      },
      selectedServiceIds,
      notes: notes.trim(),
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-register-title"
      className="fixed inset-0 z-50 bg-dark-surface-container-lowest/85 flex items-center justify-center p-gutter-md overflow-y-auto"
    >
      <div className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-xl bg-dark-surface border border-dark-outline-variant overflow-hidden">
        {/* Modal Header */}
        <div className="bg-dark-surface-container-low border-b border-dark-outline-variant px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md">
          <div className="flex flex-col">
            <h2 id="quick-register-title" className="font-title text-title-lg text-dark-on-surface">
              Registro de vehículo nuevo
            </h2>
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              {hasDraftData
                ? 'Borrador guardado automáticamente en caché'
                : 'Alta rápida y recepción inicial'}
            </span>
          </div>
          <div className="flex items-center gap-gutter-xs">
            {hasDraftData && (
              <button
                type="button"
                onClick={handleResetDraft}
                className="inline-flex items-center gap-1 min-h-10 px-gutter-sm rounded bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-error hover:border-dark-error font-label text-label-sm transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  delete_sweep
                </span>
                <span className="hidden sm:inline">Limpiar</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar formulario"
              className="inline-flex items-center justify-center w-11 h-11 rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:border-dark-primary transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-gutter-lg flex flex-col gap-gutter-xl">
          {error && (
            <div className="rounded-md bg-dark-error/15 border border-dark-error px-gutter-md py-gutter-sm font-label text-label-md text-dark-error">
              {error}
            </div>
          )}

          {/* Bloque 1: Datos del Cliente */}
          <section className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h3 className="font-headline text-headline-md text-dark-on-surface">
                Datos del cliente
              </h3>
              <span className="font-label text-label-sm text-accent">Paso 1 de 3</span>
            </div>

            <div className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="qr-owner-name" className="font-label text-label-md text-dark-on-surface">
                  Nombre completo *
                </label>
                <input
                  id="qr-owner-name"
                  type="text"
                  required
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="Ej. Mariana Castillo Ríos"
                  className="w-full min-h-14 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-body text-body-lg text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-dark-primary focus:ring-2 focus:ring-dark-primary/30"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="qr-owner-phone" className="font-label text-label-md text-dark-on-surface">
                    Teléfono / WhatsApp
                  </label>
                  <div className="flex items-stretch gap-gutter-sm">
                    <input
                      id="qr-owner-phone"
                      type="tel"
                      value={ownerPhone}
                      onChange={(e) => {
                        setOwnerPhone(e.target.value);
                        setWaVerified(false);
                      }}
                      placeholder="+58 414 123 4567"
                      className="flex-1 min-w-0 min-h-14 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-mono text-mono-md text-dark-on-surface placeholder:text-dark-outline tabular-nums focus:outline-none focus:border-dark-primary focus:ring-2 focus:ring-dark-primary/30"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyWhatsApp}
                      title="Abrir chat en WhatsApp para verificar número"
                      className={`inline-flex items-center justify-center gap-gutter-xs min-h-14 px-gutter-md rounded-md border font-label text-label-md transition-colors duration-state-change shrink-0 ${
                        waVerified
                          ? 'bg-success/15 border-success text-success'
                          : 'bg-dark-surface-container-high border-dark-outline-variant text-dark-on-surface hover:border-dark-primary'
                      }`}
                    >
                      <span className="material-symbols-outlined text-success" aria-hidden="true">
                        {waVerified ? 'verified' : 'chat'}
                      </span>
                      <span>{waVerified ? 'OK' : 'WhatsApp'}</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="qr-owner-email" className="font-label text-label-md text-dark-on-surface">
                    Correo electrónico (opcional)
                  </label>
                  <input
                    id="qr-owner-email"
                    type="email"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    placeholder="cliente@correo.com"
                    className="w-full min-h-14 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-body text-body-lg text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-dark-primary focus:ring-2 focus:ring-dark-primary/30"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Bloque 2: Datos del Vehículo */}
          <section className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h3 className="font-headline text-headline-md text-dark-on-surface">
                Datos del vehículo
              </h3>
              <span className="font-label text-label-sm text-accent">Paso 2 de 3</span>
            </div>

            <div className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-lg">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="qr-plate" className="font-label text-label-md text-dark-on-surface">
                    Placa / Matrícula *
                  </label>
                  <input
                    id="qr-plate"
                    type="text"
                    required
                    value={plate}
                    onChange={(e) => setPlate(e.target.value.toUpperCase())}
                    placeholder="Ej. NRT-592-L"
                    className="w-full min-h-14 rounded-md bg-dark-surface-container-low border-2 border-dark-primary px-gutter-md font-mono text-mono-lg uppercase text-dark-on-surface placeholder:text-dark-outline tabular-nums focus:outline-none focus:ring-2 focus:ring-dark-primary/30"
                  />
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="qr-mileage" className="font-label text-label-md text-dark-on-surface">
                    Kilometraje actual
                  </label>
                  <div className="flex items-center gap-gutter-sm min-h-14 px-gutter-md rounded-md bg-dark-surface-container-low border border-dark-outline-variant focus-within:border-dark-primary focus-within:ring-2 focus-within:ring-dark-primary/30">
                    <span className="material-symbols-outlined text-accent shrink-0" aria-hidden="true">
                      speed
                    </span>
                    <input
                      id="qr-mileage"
                      type="number"
                      min={0}
                      value={mileage}
                      onChange={(e) => setMileage(e.target.value)}
                      placeholder="42500"
                      className="w-full bg-transparent border-none font-mono text-mono-lg text-dark-on-surface placeholder:text-dark-outline tabular-nums focus:outline-none p-0"
                    />
                    <span className="font-label text-label-md text-dark-on-surface-variant shrink-0">
                      km
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="qr-make" className="font-label text-label-md text-dark-on-surface">
                    Marca
                  </label>
                  <select
                    id="qr-make"
                    value={make}
                    onChange={(e) => setMake(e.target.value)}
                    className="w-full min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-body text-body-md text-dark-on-surface focus:outline-none focus:border-dark-primary"
                  >
                    {makes.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="qr-model" className="font-label text-label-md text-dark-on-surface">
                    Modelo *
                  </label>
                  <input
                    id="qr-model"
                    type="text"
                    required
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="Ej. Corolla"
                    className="w-full min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-body text-body-md text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-dark-primary"
                  />
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="qr-year" className="font-label text-label-md text-dark-on-surface">
                    Año
                  </label>
                  <input
                    id="qr-year"
                    type="number"
                    inputMode="numeric"
                    min={1950}
                    max={2035}
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    placeholder="Ej. 2022"
                    className="w-full min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-mono text-mono-md text-dark-on-surface placeholder:text-dark-outline tabular-nums focus:outline-none focus:border-dark-primary"
                  />
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="qr-color" className="font-label text-label-md text-dark-on-surface">
                    Color
                  </label>
                  <input
                    id="qr-color"
                    type="text"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    placeholder="Ej. Gris Plata"
                    className="w-full min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-body text-body-md text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-dark-primary"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                <span className="font-label text-label-md text-dark-on-surface">Tipo de motor</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm" role="radiogroup">
                  {ENGINES.map((engine) => {
                    const active = engineType === engine;
                    return (
                      <button
                        key={engine}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setEngineType(engine)}
                        className={`min-h-12 px-gutter-md rounded border font-label text-label-md transition-colors duration-state-change ${
                          active
                            ? 'bg-dark-primary text-dark-on-primary border-dark-primary'
                            : 'bg-dark-surface-container-low text-dark-on-surface border-dark-outline-variant hover:border-dark-primary'
                        }`}
                      >
                        {engine}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Bloque 3: Servicios Disponibles (sincronizados con Catálogo) */}
          <section className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h3 className="font-headline text-headline-md text-dark-on-surface">
                Servicios disponibles
              </h3>
              <span className="font-label text-label-sm text-accent tabular-nums">
                {selectedServiceIds.length} seleccionados · Paso 3 de 3
              </span>
            </div>

            {activeServices.length === 0 ? (
              <div className="rounded-md bg-dark-surface-container border border-dark-outline-variant p-gutter-md font-body text-body-md text-dark-on-surface-variant">
                No hay servicios activos en el catálogo. Activa al menos uno en{' '}
                <span className="text-accent font-label">Catálogo de Servicios</span>.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                {activeServices.map((srv) => {
                  const selected = selectedServiceIds.includes(srv.id);
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleService(srv.id)}
                      className={`rounded-md p-gutter-md flex items-center justify-between gap-gutter-md text-left transition-colors duration-state-change ${
                        selected
                          ? 'bg-dark-surface-container-high border-2 border-dark-primary'
                          : 'bg-dark-surface-container border border-dark-outline-variant hover:border-dark-primary'
                      }`}
                    >
                      <div className="flex items-center gap-gutter-md min-w-0">
                        <div className="w-11 h-11 rounded bg-dark-surface-container-low border border-dark-outline-variant flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-accent" aria-hidden="true">
                            {srv.icon}
                          </span>
                        </div>
                        <div className="flex flex-col gap-gutter-xs min-w-0">
                          <span className="font-title text-title-lg text-dark-on-surface truncate">
                            {srv.name}
                          </span>
                          <span className="font-mono text-mono-md text-dark-on-surface-variant tabular-nums">
                            <DualPrice
                              amountUsd={srv.price}
                              layout="inline"
                              usdClassName="font-mono text-mono-md text-dark-on-surface-variant tabular-nums"
                              vesClassName="font-mono text-[12px] text-dark-outline tabular-nums"
                            />{' '}
                            · {srv.durationMinutes} min
                          </span>
                        </div>
                      </div>
                      <span
                        className={`material-symbols-outlined shrink-0 ${
                          selected ? 'text-accent' : 'text-dark-outline'
                        }`}
                        aria-hidden="true"
                      >
                        {selected ? 'check_circle' : 'radio_button_unchecked'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex flex-col gap-gutter-xs pt-gutter-sm">
              <label htmlFor="qr-notes" className="font-label text-label-md text-dark-on-surface">
                Otras observaciones o falla específica
              </label>
              <textarea
                id="qr-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Describe ruidos, testigos encendidos o indicaciones adicionales del cliente..."
                className="w-full rounded-md bg-dark-surface-container border border-dark-outline-variant px-gutter-md py-gutter-md font-body text-body-lg text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-dark-primary focus:ring-2 focus:ring-dark-primary/30"
              />
            </div>
          </section>

          {/* Footer Submit */}
          <div className="pt-gutter-sm border-t border-dark-outline-variant flex flex-col sm:flex-row gap-gutter-sm justify-end">
            <button
              type="button"
              onClick={onClose}
              className="min-h-14 px-gutter-lg rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-label text-label-lg hover:bg-dark-surface-container-highest transition-colors duration-state-change"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-gutter-sm min-h-14 px-gutter-lg rounded bg-dark-primary text-dark-on-primary font-label text-label-lg hover:bg-accent/90 active:scale-[0.99] transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                directions_car
              </span>
              <span>Guardar Vehículo e Iniciar Recepción</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
