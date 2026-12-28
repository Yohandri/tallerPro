import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { DualPrice } from '../components/DualPrice';
import { QrScannerModal } from '../components/QrScannerModal';
import { QuickRegisterModal } from '../components/QuickRegisterModal';
import { VehicleQrModal } from '../components/VehicleQrModal';
import {
  IS_MOCK_ENABLED,
  createWorkOrder,
  getActiveServices,
  getVehicles,
  getWorkOrders,
  normalizePlate,
  registerVehicle,
  searchVehicles,
  updateVehicleMileage,
} from '../services/storage';
import type { OrderStage, ServiceItem, VehicleRecord } from '../types/workshop';

const STAGE_LABELS: Record<OrderStage, string> = {
  recepcion: 'En Recepción',
  diagnostico: 'En Diagnóstico',
  reparacion: 'En Reparación',
  entrega: 'Listo para Entrega',
};

export function ReceptionPage() {
  const navigate = useNavigate();
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('placa') ?? (IS_MOCK_ENABLED ? 'ABC-482-M' : '');

  const [query, setQuery] = useState(initialQuery);
  const [vehicles, setVehicles] = useState<VehicleRecord[]>(() => getVehicles());
  const [activeOrders] = useState(() => getWorkOrders());
  const [activeServices, setActiveServices] = useState<ServiceItem[]>(() => getActiveServices());
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [recordLoaded, setRecordLoaded] = useState<boolean>(Boolean(searchParams.get('placa')));
  const [showQuickRegister, setShowQuickRegister] = useState(false);
  const [showQrScanner, setShowQrScanner] = useState(false);
  const [qrModalVehicle, setQrModalVehicle] = useState<VehicleRecord | null>(null);

  // New reception order state for loaded vehicle
  const [currentMileage, setCurrentMileage] = useState('');
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [receptionNotes, setReceptionNotes] = useState('');

  // Keep active services in sync whenever user returns from Services Catalog
  useEffect(() => {
    const syncServices = () => setActiveServices(getActiveServices());
    syncServices();
    window.addEventListener('focus', syncServices);
    return () => window.removeEventListener('focus', syncServices);
  }, []);

  const matches = useMemo(() => {
    if (!query.trim()) return [];
    return searchVehicles(query);
  }, [query, vehicles]);

  const activeMatch: VehicleRecord | null = useMemo(() => {
    if (selectedVehicleId) {
      const found = vehicles.find((v) => v.id === selectedVehicleId);
      if (found) return found;
    }
    return matches[0] ?? null;
  }, [matches, selectedVehicleId, vehicles]);

  const existingOpenOrder = useMemo(() => {
    if (!activeMatch) return null;
    return (
      activeOrders.find(
        (o) => o.vehicleId === activeMatch.id || o.plate === activeMatch.plate
      ) ?? null
    );
  }, [activeMatch, activeOrders]);

  // Auto-populate current mileage when matched vehicle changes
  useEffect(() => {
    if (activeMatch) {
      setCurrentMileage(String(activeMatch.mileage));
    }
  }, [activeMatch?.id]);

  // Filter out any previously selected service IDs that were disabled in catalog
  useEffect(() => {
    const activeSet = new Set(activeServices.map((s) => s.id));
    setSelectedServiceIds((prev) => prev.filter((id) => activeSet.has(id)));
  }, [activeServices]);

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setSelectedVehicleId(null);
    if (!value.trim()) {
      setRecordLoaded(false);
      setSearchParams({});
    }
  };

  const handleResetSearch = () => {
    setQuery('');
    setSelectedVehicleId(null);
    setRecordLoaded(false);
    setSelectedServiceIds([]);
    setReceptionNotes('');
    setSearchParams({});
    window.setTimeout(() => searchInputRef.current?.focus(), 0);
  };

  const handleQuickScan = () => {
    setShowQrScanner(true);
  };

  const handleQrDetected = (scannedPlate: string) => {
    const normalized = normalizePlate(scannedPlate);
    setShowQrScanner(false);
    setQuery(normalized);
    setSearchParams({ placa: normalized });

    const found = searchVehicles(normalized);
    if (found.length > 0) {
      setSelectedVehicleId(found[0].id);
      setRecordLoaded(true);
    } else {
      setSelectedVehicleId(null);
      setRecordLoaded(false);
    }
  };

  const handleSelectSuggestion = (vehicle: VehicleRecord) => {
    setQuery(vehicle.plate);
    setSelectedVehicleId(vehicle.id);
    setRecordLoaded(true);
    setSearchParams({ placa: vehicle.plate });
  };

  const toggleService = (serviceId: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId) ? prev.filter((id) => id !== serviceId) : [...prev, serviceId]
    );
  };

  const handleCreateOrderForExisting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMatch) return;

    const numericMileage = Number(currentMileage);
    let updatedVehicle = activeMatch;
    if (!Number.isNaN(numericMileage) && numericMileage > 0) {
      const nextVehicles = updateVehicleMileage(activeMatch.id, numericMileage);
      setVehicles(nextVehicles);
      updatedVehicle = nextVehicles.find((v) => v.id === activeMatch.id) ?? activeMatch;
    }

    const chosenServices = activeServices.filter((s) => selectedServiceIds.includes(s.id));
    const created = createWorkOrder({
      vehicle: updatedVehicle,
      selectedServices: chosenServices,
      notes: receptionNotes,
    });

    navigate(`/inspeccion/${created.id}`, {
      state: { justCreated: true },
    });
  };

  const handleQuickRegisterSubmit = (payload: {
    vehicle: Omit<VehicleRecord, 'id' | 'history'>;
    selectedServiceIds: string[];
    notes: string;
  }) => {
    const newVehicle = registerVehicle(payload.vehicle);
    const allVehicles = getVehicles();
    setVehicles(allVehicles);

    const chosenServices = activeServices.filter((s) =>
      payload.selectedServiceIds.includes(s.id)
    );
    const created = createWorkOrder({
      vehicle: newVehicle,
      selectedServices: chosenServices,
      notes: payload.notes,
    });

    setShowQuickRegister(false);
    navigate(`/inspeccion/${created.id}`, {
      state: { justCreated: true },
    });
  };

  const selectedServicesTotal = useMemo(() => {
    return activeServices
      .filter((s) => selectedServiceIds.includes(s.id))
      .reduce((acc, s) => acc + s.price, 0);
  }, [activeServices, selectedServiceIds]);

  return (
    <div className="min-h-full flex flex-col bg-dark-surface">
      <main className="flex-1 w-full max-w-3xl mx-auto px-page-margin py-gutter-lg sm:py-gutter-xl flex flex-col gap-gutter-lg">
        {/* Screen Heading */}
        <section className="flex flex-col gap-gutter-xs">
          <h1 className="font-display text-display-md-mobile md:text-display-md text-dark-on-surface text-balance">
            Recepción de vehículos
          </h1>
          <p className="font-body text-body-lg text-dark-on-surface-variant text-pretty">
            Busca por número de placa, matrícula o nombre del cliente para cargar el historial al
            instante.
          </p>
        </section>

        {/* Prominent Central Search + Quick Scan */}
        <section aria-label="Búsqueda de vehículo" className="relative flex flex-col gap-gutter-sm">
          <div className="flex flex-col sm:flex-row items-stretch gap-gutter-md">
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                if (activeMatch) setRecordLoaded(true);
              }}
              className="flex-1 flex items-center gap-gutter-sm min-h-16 px-gutter-md py-gutter-sm rounded-md bg-dark-surface-container-low border-2 border-dark-outline-variant focus-within:border-dark-primary focus-within:ring-2 focus-within:ring-dark-primary/30 transition-colors duration-state-change ease-state-change"
            >
              <span className="material-symbols-outlined text-accent shrink-0" aria-hidden="true">
                search
              </span>
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                aria-label="Buscar por placa, matrícula o nombre del cliente"
                placeholder="Placa, matrícula o cliente..."
                autoComplete="off"
                className="w-full bg-transparent border-none text-body-lg font-body text-dark-on-surface placeholder:text-dark-outline focus:outline-none p-0"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => handleQueryChange('')}
                  aria-label="Limpiar búsqueda"
                  className="inline-flex items-center justify-center w-10 h-10 rounded bg-dark-surface-container-high text-dark-on-surface-variant hover:text-dark-on-surface shrink-0 transition-colors duration-state-change ease-state-change"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    close
                  </span>
                </button>
              )}
            </form>

            <button
              type="button"
              onClick={handleQuickScan}
              className="inline-flex items-center justify-center gap-gutter-sm min-h-16 px-gutter-lg py-gutter-md rounded-md bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-label hover:border-dark-primary hover:bg-dark-surface-container-highest active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary transition-colors duration-state-change ease-state-change shrink-0"
            >
              <span className="material-symbols-outlined text-accent" aria-hidden="true">
                qr_code_scanner
              </span>
              <span className="font-label text-label-lg">Escaneo rápido</span>
            </button>
          </div>

          {/* Multiple matches suggestions */}
          {matches.length > 1 && (
            <ul
              role="listbox"
              aria-label="Coincidencias encontradas"
              className="rounded-md bg-dark-surface-container border border-dark-outline-variant divide-y divide-dark-outline-variant overflow-hidden"
            >
              {matches.slice(0, 4).map((v) => (
                <li key={v.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectSuggestion(v)}
                    className="w-full px-gutter-md py-3 flex items-center justify-between gap-gutter-md hover:bg-dark-surface-container-high text-left transition-colors duration-state-change"
                  >
                    <span className="font-mono text-mono-md text-dark-on-surface tabular-nums">
                      {v.plate}
                    </span>
                    <span className="font-body text-body-md text-dark-on-surface-variant truncate">
                      {v.ownerName} · {v.make} {v.model} {v.year}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Active Order Warning Banner (prevents duplicate orders) */}
        {activeMatch && existingOpenOrder && (
          <div
            role="status"
            className="rounded-lg bg-warning/15 border border-warning p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
          >
            <div className="flex items-start gap-gutter-sm">
              <span className="material-symbols-outlined text-warning shrink-0 mt-0.5" aria-hidden="true">
                garage
              </span>
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-label-md text-dark-on-surface">
                  Este vehículo ya está en el taller (#{existingOpenOrder.orderNumber})
                </span>
                <span className="font-body text-body-md text-dark-on-surface-variant">
                  Estado actual:{' '}
                  <strong className="text-warning">{STAGE_LABELS[existingOpenOrder.stage]}</strong>{' '}
                  · {existingOpenOrder.summary}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-xs shrink-0">
              <Link
                to={`/orden/${existingOpenOrder.id}`}
                className="inline-flex items-center gap-1 min-h-10 px-gutter-md rounded bg-dark-primary text-dark-on-primary font-label text-label-sm hover:bg-accent/90 transition-colors"
              >
                <span>Abrir orden activa</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
              <Link
                to={`/inspeccion/${existingOpenOrder.id}`}
                className="inline-flex items-center gap-1 min-h-10 px-gutter-sm rounded bg-dark-surface-container-high border border-dark-outline-variant hover:border-dark-primary font-label text-label-sm text-dark-on-surface transition-colors"
              >
                <span>Inspección</span>
              </Link>
            </div>
          </div>
        )}

        {/* Instant Vehicle Preview Card or No Match */}
        <section aria-live="polite" className="flex flex-col gap-gutter-md">
          {activeMatch ? (
            <article className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-lg">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-lg items-center">
                {/* Vehicle visual badge card */}
                <div className="md:col-span-5 h-44 sm:h-48 rounded bg-dark-surface-container-low border border-dark-outline-variant flex flex-col items-center justify-center gap-gutter-sm p-gutter-md">
                  <span
                    className="material-symbols-outlined text-[56px] text-accent"
                    aria-hidden="true"
                  >
                    directions_car
                  </span>
                  <span className="font-mono text-mono-md text-dark-on-surface-variant">
                    {activeMatch.color} · {activeMatch.engineType}
                  </span>
                </div>

                <div className="md:col-span-7 flex flex-col gap-gutter-md">
                  {/* Plate & Match Status + Switch Vehicle */}
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                    <span className="font-mono text-mono-lg tabular-nums px-gutter-md py-gutter-xs rounded-sm bg-dark-surface-container-highest text-dark-on-surface border border-dark-outline-variant">
                      {activeMatch.plate}
                    </span>
                    <div className="flex items-center gap-gutter-xs">
                      <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-dark-surface-container-high border border-dark-outline-variant">
                        <span className="w-2 h-2 rounded-full bg-success" aria-hidden="true" />
                        <span className="font-label text-label-sm text-dark-on-surface-variant">
                          Registrado
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={handleResetSearch}
                        className="inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-full bg-dark-surface-container-low border border-dark-outline-variant hover:border-dark-primary font-label text-label-sm text-dark-on-surface-variant hover:text-dark-on-surface transition-colors"
                      >
                        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                          search
                        </span>
                        <span>Otro vehículo</span>
                      </button>
                    </div>
                  </div>

                  {/* Brand, Model & Year */}
                  <header className="flex flex-col gap-gutter-xs">
                    <h2 className="font-headline text-headline-md text-dark-on-surface">
                      {activeMatch.make} {activeMatch.model}
                    </h2>
                    <p className="font-body text-body-md text-dark-on-surface-variant">
                      Año {activeMatch.year} · {activeMatch.bodyType}
                    </p>
                  </header>

                  {/* Owner & Previous Mileage */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm pt-gutter-sm border-t border-dark-outline-variant">
                    <div className="flex items-center gap-gutter-sm">
                      <span
                        className="material-symbols-outlined text-dark-on-surface-variant shrink-0"
                        aria-hidden="true"
                      >
                        person
                      </span>
                      <div className="flex flex-col">
                        <span className="font-label text-label-sm text-dark-on-surface-variant">
                          Propietario
                        </span>
                        <span className="font-label text-label-md text-dark-on-surface">
                          {activeMatch.ownerName}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-gutter-sm">
                      <span
                        className="material-symbols-outlined text-dark-on-surface-variant shrink-0"
                        aria-hidden="true"
                      >
                        speed
                      </span>
                      <div className="flex flex-col">
                        <span className="font-label text-label-sm text-dark-on-surface-variant">
                          Kilometraje anterior
                        </span>
                        <span className="font-mono text-mono-md text-dark-on-surface tabular-nums">
                          {activeMatch.mileage.toLocaleString('es-MX')} km
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <footer className="grid grid-cols-1 sm:grid-cols-12 gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => setRecordLoaded((v) => !v)}
                  className="sm:col-span-8 w-full inline-flex items-center justify-center gap-gutter-sm min-h-14 px-gutter-lg py-gutter-md rounded bg-dark-primary text-dark-on-primary font-label hover:bg-accent/90 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-on-surface transition-colors duration-state-change ease-state-change"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    {recordLoaded ? 'expand_less' : 'assignment'}
                  </span>
                  <span className="font-label text-label-lg">
                    {recordLoaded
                      ? 'Ocultar ficha e historial'
                      : 'Cargar ficha e historial'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setQrModalVehicle(activeMatch)}
                  className="sm:col-span-4 w-full inline-flex items-center justify-center gap-gutter-xs min-h-14 px-gutter-md py-gutter-md rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-label hover:border-dark-primary hover:bg-dark-surface-container-highest active:scale-[0.99] transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-accent" aria-hidden="true">
                    qr_code_2
                  </span>
                  <span className="font-label text-label-md">QR / Compartir</span>
                </button>
              </footer>
            </article>
          ) : query.trim() ? (
            <div className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col items-center text-center gap-gutter-md">
              <span
                className="material-symbols-outlined text-[40px] text-dark-on-surface-variant"
                aria-hidden="true"
              >
                no_crash
              </span>
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-title text-title-lg text-dark-on-surface">
                  Sin coincidencias para &ldquo;{query.trim().toUpperCase()}&rdquo;
                </h2>
                <p className="font-body text-body-md text-dark-on-surface-variant max-w-prose">
                  Verifica la placa ingresada o registra el vehículo como un nuevo ingreso en el
                  taller.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowQuickRegister(true)}
                className="inline-flex items-center justify-center gap-gutter-sm min-h-14 px-gutter-lg rounded bg-dark-primary text-dark-on-primary font-label text-label-lg hover:bg-accent/90 active:scale-[0.99] transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  add_circle
                </span>
                <span>Abrir registro rápido para {query.trim().toUpperCase()}</span>
              </button>
            </div>
          ) : (
            <div className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
              <span className="font-label text-label-sm text-dark-on-surface-variant">
                Placas recientes en base de datos
              </span>
              {vehicles.length === 0 ? (
                <p className="font-body text-body-md text-dark-on-surface-variant">
                  Todavía no hay vehículos registrados en este dispositivo. Usa el botón{' '}
                  <strong className="text-dark-on-surface">Registrar vehículo nuevo</strong> para
                  comenzar.
                </p>
              ) : (
                <div className="flex flex-wrap gap-gutter-xs">
                  {vehicles.slice(0, 6).map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => handleSelectSuggestion(v)}
                      className="font-mono text-mono-md px-gutter-md py-gutter-sm rounded-sm bg-dark-surface-container-high border border-dark-outline-variant hover:border-dark-primary text-dark-on-surface transition-colors duration-state-change"
                    >
                      {v.plate}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Loaded Full Record + History + Active Services Reception Form */}
          {activeMatch && recordLoaded && (
            <div className="flex flex-col gap-gutter-lg">
              {/* Client & History Card */}
              <section className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex flex-wrap items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-dark-outline-variant">
                  <div className="flex flex-col">
                    <h3 className="font-headline text-headline-md text-dark-on-surface">
                      Expediente e historial previo
                    </h3>
                    <span className="font-body text-body-md text-dark-on-surface-variant">
                      {activeMatch.ownerName} · {activeMatch.ownerPhone}
                      {activeMatch.ownerEmail ? ` · ${activeMatch.ownerEmail}` : ''}
                    </span>
                  </div>
                  <span className="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full bg-dark-surface-container-high text-dark-on-surface-variant tabular-nums">
                    {activeMatch.history.length} visitas previas
                  </span>
                </div>

                {activeMatch.history.length === 0 ? (
                  <p className="font-body text-body-md text-dark-on-surface-variant">
                    Primera visita registrada para este vehículo.
                  </p>
                ) : (
                  <div className="flex flex-col gap-gutter-sm">
                    {activeMatch.history.map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                      >
                        <div className="flex flex-col gap-gutter-xs">
                          <div className="flex flex-wrap items-center gap-gutter-sm">
                            <span className="font-mono text-mono-md text-accent tabular-nums">
                              #{entry.orderNumber}
                            </span>
                            <span className="font-label text-label-sm text-dark-on-surface-variant">
                              {entry.date} · {entry.technician}
                            </span>
                          </div>
                          <p className="font-body text-body-md text-dark-on-surface">
                            {entry.summary}
                          </p>
                        </div>
                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-gutter-xs shrink-0">
                          <DualPrice
                            amountUsd={entry.totalCost}
                            align="right"
                            showUsdSuffix
                            usdClassName="font-mono text-mono-md text-dark-on-surface tabular-nums"
                          />
                          <span className="font-mono text-[13px] text-dark-on-surface-variant tabular-nums">
                            {entry.mileage.toLocaleString('es-MX')} km
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Active Reception Form (uses ONLY active services from Catalog) */}
              <form
                onSubmit={handleCreateOrderForExisting}
                className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
              >
                <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                  <div className="flex flex-col">
                    <h3 className="font-headline text-headline-md text-dark-on-surface">
                      Servicios para esta recepción
                    </h3>
                    <span className="font-body text-body-md text-dark-on-surface-variant">
                      Mostrando los {activeServices.length} servicios activos del catálogo
                    </span>
                  </div>
                  <Link
                    to="/servicios"
                    className="inline-flex items-center gap-1 font-label text-label-sm text-accent hover:underline"
                  >
                    <span>Configurar catálogo</span>
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      tune
                    </span>
                  </Link>
                </div>

                {activeServices.length === 0 ? (
                  <div className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-gutter-md font-body text-body-md text-dark-on-surface-variant">
                    No hay servicios activos. Actívalos en{' '}
                    <Link to="/servicios" className="text-accent font-label underline">
                      Catálogo de Servicios
                    </Link>
                    .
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
                          className={`rounded-md p-gutter-md flex items-center justify-between gap-gutter-sm text-left transition-colors duration-state-change ${
                            selected
                              ? 'bg-dark-surface-container-high border-2 border-dark-primary'
                              : 'bg-dark-surface-container-low border border-dark-outline-variant hover:border-dark-primary'
                          }`}
                        >
                          <div className="flex items-center gap-gutter-sm min-w-0">
                            <span
                              className="material-symbols-outlined text-accent shrink-0"
                              aria-hidden="true"
                            >
                              {srv.icon}
                            </span>
                            <div className="flex flex-col min-w-0">
                              <span className="font-label text-label-md text-dark-on-surface truncate">
                                {srv.name}
                              </span>
                              <span className="font-mono text-[13px] text-dark-on-surface-variant tabular-nums">
                                <DualPrice
                                  amountUsd={srv.price}
                                  layout="inline"
                                  usdClassName="font-mono text-[13px] text-dark-on-surface-variant tabular-nums"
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

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md pt-gutter-xs">
                  <div className="flex flex-col gap-gutter-xs">
                    <label
                      htmlFor="rec-mileage"
                      className="font-label text-label-md text-dark-on-surface"
                    >
                      Kilometraje de ingreso
                    </label>
                    <input
                      id="rec-mileage"
                      type="number"
                      min={0}
                      value={currentMileage}
                      onChange={(e) => setCurrentMileage(e.target.value)}
                      className="w-full min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-mono text-mono-md text-dark-on-surface tabular-nums focus:outline-none focus:border-dark-primary"
                    />
                  </div>
                  <div className="flex flex-col gap-gutter-xs sm:col-span-2">
                    <label
                      htmlFor="rec-notes"
                      className="font-label text-label-md text-dark-on-surface"
                    >
                      Observaciones / falla reportada
                    </label>
                    <input
                      id="rec-notes"
                      type="text"
                      value={receptionNotes}
                      onChange={(e) => setReceptionNotes(e.target.value)}
                      placeholder="Ej. Vibración al frenar en carretera..."
                      className="w-full min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-body text-body-md text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-dark-primary"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-sm border-t border-dark-outline-variant">
                  <div className="flex flex-col">
                    <span className="font-label text-label-sm text-dark-on-surface-variant">
                      Estimado inicial ({selectedServiceIds.length} servicios)
                    </span>
                    <DualPrice
                      amountUsd={selectedServicesTotal}
                      showUsdSuffix
                      usdClassName="font-mono text-mono-lg text-dark-on-surface tabular-nums"
                    />
                  </div>

                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-gutter-sm min-h-14 px-gutter-lg rounded bg-dark-primary text-dark-on-primary font-label text-label-lg hover:bg-accent/90 active:scale-[0.99] transition-colors duration-state-change"
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      playlist_add_check
                    </span>
                    <span>Iniciar Orden de Recepción</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </section>

        {/* Secondary Action: Register New Vehicle */}
        <section aria-label="Registro de vehículo nuevo" className="pt-gutter-sm">
          <button
            type="button"
            onClick={() => setShowQuickRegister(true)}
            className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-14 px-gutter-lg py-gutter-md rounded-md bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-label hover:border-dark-primary hover:bg-dark-surface-container-highest active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary transition-colors duration-state-change ease-state-change"
          >
            <span className="material-symbols-outlined text-accent" aria-hidden="true">
              add_circle
            </span>
            <span className="font-label text-label-lg">Registrar vehículo nuevo</span>
          </button>
        </section>
      </main>

      {showQuickRegister && (
        <QuickRegisterModal
          initialPlate={activeMatch ? '' : query.trim().toUpperCase()}
          activeServices={activeServices}
          onClose={() => setShowQuickRegister(false)}
          onSubmit={handleQuickRegisterSubmit}
        />
      )}

      {showQrScanner && (
        <QrScannerModal
          onDetected={handleQrDetected}
          onClose={() => setShowQrScanner(false)}
        />
      )}

      {qrModalVehicle && (
        <VehicleQrModal
          vehicle={qrModalVehicle}
          onClose={() => setQrModalVehicle(null)}
        />
      )}
    </div>
  );
}
