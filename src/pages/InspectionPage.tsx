import { useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { OrderWorkflowBar } from '../components/OrderWorkflowBar';
import { getWorkOrderById, saveOrderDamages } from '../services/storage';
import type { DamageMarker, DamageType, DiagramView } from '../types/workshop';

const DAMAGE_TYPES: Array<{ type: DamageType; icon: string }> = [
  { type: 'Rayón', icon: 'gesture' },
  { type: 'Abolladura', icon: 'compress' },
  { type: 'Falta pieza', icon: 'extension_off' },
  { type: 'Cristal roto', icon: 'broken_image' },
  { type: 'Desgaste', icon: 'tire_repair' },
];

function getMarkerStyle(damageType: DamageType): {
  pinClass: string;
  pillTextClass: string;
} {
  switch (damageType) {
    case 'Abolladura':
    case 'Cristal roto':
      return {
        pinClass: 'bg-light-error text-light-on-error',
        pillTextClass: 'text-dark-error',
      };
    case 'Falta pieza':
      return {
        pinClass: 'bg-warning text-on-warning',
        pillTextClass: 'text-warning',
      };
    default:
      return {
        pinClass: 'bg-dark-primary text-dark-on-primary',
        pillTextClass: 'text-accent',
      };
  }
}

function detectZone(view: DiagramView, xPercent: number, yPercent: number): string {
  if (view === 'Vista superior') {
    if (yPercent < 20) return 'Parachoques delantero';
    if (yPercent < 34) return 'Cofre / Capó';
    if (yPercent < 44) return 'Parabrisas delantero';
    if (yPercent > 82) return 'Parachoques trasero';
    if (yPercent > 70) return 'Medallón / Cajuela';
    if (xPercent < 34) return 'Costado izquierdo';
    if (xPercent > 66) return 'Costado derecho';
    return 'Techo';
  }

  // Vista lateral derecha (Frente a la izquierda)
  if (xPercent < 22) return 'Salpicadera / Frente derecho';
  if (xPercent < 38) return yPercent > 60 ? 'Rueda delantera derecha' : 'Puerta delantera derecha';
  if (xPercent < 68) return yPercent < 45 ? 'Ventanilla / Pilar lateral' : 'Puerta trasera derecha';
  if (xPercent < 84) return yPercent > 60 ? 'Rueda trasera derecha' : 'Costado trasero derecho';
  return 'Esquina trasera derecha';
}

export function InspectionPage() {
  const { ordenId = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const initialOrder = useMemo(() => getWorkOrderById(ordenId), [ordenId]);
  const [damages, setDamages] = useState<DamageMarker[]>(() => initialOrder?.damages ?? []);
  const [selectedDamageType, setSelectedDamageType] = useState<DamageType>('Rayón');
  const [customNote, setCustomNote] = useState('');
  const [activeMarkerId, setActiveMarkerId] = useState<string | null>(
    () => initialOrder?.damages[0]?.id ?? null
  );
  const [savedToast, setSavedToast] = useState(false);
  const [showCreatedBanner, setShowCreatedBanner] = useState<boolean>(() =>
    Boolean((location.state as { justCreated?: boolean } | null)?.justCreated)
  );

  if (!initialOrder) {
    return (
      <main className="flex-1 w-full max-w-3xl mx-auto px-page-margin py-gutter-xl">
        <div className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
          <span className="material-symbols-outlined text-[40px] text-dark-error" aria-hidden="true">
            error
          </span>
          <h1 className="font-headline text-headline-md text-dark-on-surface">
            Orden no encontrada
          </h1>
          <p className="font-body text-body-md text-dark-on-surface-variant">
            No se encontró la orden solicitada ({ordenId}).
          </p>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-gutter-sm min-h-12 px-gutter-lg rounded bg-dark-primary text-dark-on-primary font-label text-label-md"
          >
            Volver al Dashboard
          </Link>
        </div>
      </main>
    );
  }

  const progressPct = Math.round(
    (initialOrder.completedTasks / Math.max(1, initialOrder.totalTasks)) * 100
  );

  const persistDamages = (nextDamages: DamageMarker[]) => {
    const renumbered = nextDamages.map((item, idx) => ({ ...item, number: idx + 1 }));
    setDamages(renumbered);
    saveOrderDamages(initialOrder.id, renumbered);
  };

  const handleDiagramClick = (view: DiagramView, event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const xPercent = Math.round(((event.clientX - rect.left) / rect.width) * 100);
    const yPercent = Math.round(((event.clientY - rect.top) / rect.height) * 100);

    const clampedX = Math.max(6, Math.min(94, xPercent));
    const clampedY = Math.max(6, Math.min(94, yPercent));
    const zoneLabel = detectZone(view, clampedX, clampedY);

    const newMarker: DamageMarker = {
      id: `dmg-${Date.now()}`,
      number: damages.length + 1,
      view,
      xPercent: clampedX,
      yPercent: clampedY,
      zoneLabel,
      damageType: selectedDamageType,
      note:
        customNote.trim() ||
        `${selectedDamageType} registrado en ${zoneLabel.toLowerCase()} (${view}).`,
    };

    const next = [...damages, newMarker];
    persistDamages(next);
    setActiveMarkerId(newMarker.id);
    setCustomNote('');
    setSavedToast(false);
  };

  const handleDeleteFinding = (id: string) => {
    const next = damages.filter((d) => d.id !== id);
    persistDamages(next);
    if (activeMarkerId === id) {
      setActiveMarkerId(next[0]?.id ?? null);
    }
  };

  const handleAttachPhoto = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || damages.length === 0) return;

    const targetId = activeMarkerId ?? damages[damages.length - 1].id;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const next = damages.map((d) =>
        d.id === targetId ? { ...d, photoDataUrl: reader.result as string } : d
      );
      persistDamages(next);
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const handleSaveAndContinue = () => {
    saveOrderDamages(initialOrder.id, damages);
    setSavedToast(true);
    navigate(`/orden/${initialOrder.id}`);
  };

  const topMarkers = damages.filter((d) => d.view === 'Vista superior');
  const sideMarkers = damages.filter((d) => d.view === 'Vista lateral derecha');

  return (
    <div className="min-h-full flex flex-col bg-dark-surface">
      {/* Contextual Header */}
      <header className="sticky top-0 z-10 bg-dark-surface-container-low border-b border-dark-outline-variant">
        <div className="max-w-3xl mx-auto px-page-margin py-gutter-md flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <Link
              to="/dashboard"
              aria-label="Volver al dashboard"
              className="inline-flex items-center justify-center w-12 h-12 rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:border-dark-primary hover:bg-dark-surface-container-highest transition-colors duration-state-change shrink-0"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                arrow_back
              </span>
            </Link>
            <div className="flex flex-col min-w-0">
              <h1 className="font-title text-title-lg text-dark-on-surface leading-none truncate">
                Inspección visual y daños
              </h1>
              <span className="font-label text-label-sm text-dark-on-surface-variant tabular-nums mt-1 truncate">
                {initialOrder.plate} · {initialOrder.vehicleTitle} · #{initialOrder.orderNumber}
              </span>
            </div>
          </div>

          <span className="font-mono text-mono-md px-gutter-sm py-gutter-xs rounded-sm bg-dark-surface-container-highest text-dark-on-surface border border-dark-primary tabular-nums shrink-0">
            {damages.length} {damages.length === 1 ? 'daño' : 'daños'}
          </span>
        </div>
      </header>

      <OrderWorkflowBar
        orderId={initialOrder.id}
        damagesCount={damages.length}
        progressPct={progressPct}
        authorized={Boolean(initialOrder.authorizedAt)}
      />

      {/* Main Inspection Workspace */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-xl">
        {showCreatedBanner && (
          <div
            role="status"
            className="rounded-lg bg-success/15 border border-success p-gutter-md flex items-start justify-between gap-gutter-sm"
          >
            <div className="flex items-start gap-gutter-sm">
              <span className="material-symbols-outlined text-success shrink-0 mt-0.5" aria-hidden="true">
                check_circle
              </span>
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-label-md text-dark-on-surface">
                  Orden #{initialOrder.orderNumber} creada correctamente
                </span>
                <span className="font-body text-body-md text-dark-on-surface-variant">
                  Paso 1 de 4: Marca daños visuales si existen, o toca{' '}
                  <strong className="text-dark-on-surface">Guardar inspección y continuar</strong>{' '}
                  para ir directo a la Orden Activa.
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowCreatedBanner(false)}
              aria-label="Cerrar aviso"
              className="inline-flex items-center justify-center w-8 h-8 rounded text-dark-on-surface-variant hover:text-dark-on-surface shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        )}
        {/* BLOQUE 1: Diagrama interactivo del vehículo (Superior y Lateral) */}
        <section aria-labelledby="diagram-heading" className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 id="diagram-heading" className="font-headline text-headline-md text-dark-on-surface">
              Diagrama del vehículo
            </h2>
            <span className="font-label text-label-sm text-accent shrink-0">
              Toca una zona para marcar &ldquo;{selectedDamageType}&rdquo;
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {/* Vista Superior */}
            <div className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-dark-on-surface">Vista superior</span>
                <span className="font-label text-label-sm text-dark-on-surface-variant">
                  Frente ↑
                </span>
              </div>

              <div
                role="button"
                tabIndex={0}
                aria-label="Diagrama vista superior: haz clic para agregar marcador de daño"
                onClick={(e) => handleDiagramClick('Vista superior', e)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    const newMarker: DamageMarker = {
                      id: `dmg-${Date.now()}`,
                      number: damages.length + 1,
                      view: 'Vista superior',
                      xPercent: 50,
                      yPercent: 50,
                      zoneLabel: 'Techo',
                      damageType: selectedDamageType,
                      note: customNote.trim() || `${selectedDamageType} en techo.`,
                    };
                    persistDamages([...damages, newMarker]);
                    setActiveMarkerId(newMarker.id);
                  }
                }}
                className="relative w-full h-56 rounded bg-dark-surface-container-low border border-dark-outline-variant hover:border-dark-primary flex items-center justify-center cursor-crosshair overflow-hidden select-none transition-colors duration-state-change"
              >
                <svg
                  viewBox="0 0 220 320"
                  className="w-full h-full p-gutter-sm pointer-events-none"
                  aria-hidden="true"
                >
                  <rect
                    x="46"
                    y="20"
                    width="128"
                    height="280"
                    rx="28"
                    fill="none"
                    stroke="#C2C6D0"
                    strokeWidth="2.5"
                  />
                  <path d="M52 72 Q110 64 168 72" fill="none" stroke="#8C919A" strokeWidth="1.5" />
                  <path
                    d="M68 24 L68 68 M152 24 L152 68"
                    fill="none"
                    stroke="#8C919A"
                    strokeWidth="1.2"
                    strokeDasharray="4 3"
                  />
                  <path
                    d="M56 84 L164 84 L156 122 L64 122 Z"
                    fill="none"
                    stroke="#C2C6D0"
                    strokeWidth="1.8"
                  />
                  <rect
                    x="64"
                    y="128"
                    width="92"
                    height="106"
                    rx="10"
                    fill="none"
                    stroke="#8C919A"
                    strokeWidth="1.5"
                  />
                  <line x1="74" y1="126" x2="74" y2="236" stroke="#8C919A" strokeWidth="1.2" />
                  <line x1="146" y1="126" x2="146" y2="236" stroke="#8C919A" strokeWidth="1.2" />
                  <path
                    d="M64 240 L156 240 L162 272 L58 272 Z"
                    fill="none"
                    stroke="#C2C6D0"
                    strokeWidth="1.8"
                  />
                  <path d="M46 92 L30 98 L30 112 L46 110" fill="none" stroke="#C2C6D0" strokeWidth="1.8" />
                  <path
                    d="M174 92 L190 98 L190 112 L174 110"
                    fill="none"
                    stroke="#C2C6D0"
                    strokeWidth="1.8"
                  />
                  <line x1="46" y1="168" x2="64" y2="168" stroke="#8C919A" strokeWidth="1.5" />
                  <line x1="156" y1="168" x2="174" y2="168" stroke="#8C919A" strokeWidth="1.5" />
                  <line x1="46" y1="226" x2="64" y2="226" stroke="#8C919A" strokeWidth="1.5" />
                  <line x1="156" y1="226" x2="174" y2="226" stroke="#8C919A" strokeWidth="1.5" />
                </svg>

                {topMarkers.map((marker) => {
                  const style = getMarkerStyle(marker.damageType);
                  const isSelected = activeMarkerId === marker.id;
                  return (
                    <button
                      key={marker.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveMarkerId(marker.id);
                      }}
                      aria-label={`Marcador ${marker.number}: ${marker.zoneLabel} (${marker.damageType})`}
                      style={{ top: `${marker.yPercent}%`, left: `${marker.xPercent}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full font-mono text-label-md border-2 border-dark-on-surface flex items-center justify-center transition-transform duration-state-change ${
                        style.pinClass
                      } ${isSelected ? 'scale-115 ring-2 ring-dark-primary' : ''}`}
                    >
                      {marker.number}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Vista Lateral */}
            <div className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-dark-on-surface">
                  Vista lateral derecha
                </span>
                <span className="font-label text-label-sm text-dark-on-surface-variant">
                  ← Frente
                </span>
              </div>

              <div
                role="button"
                tabIndex={0}
                aria-label="Diagrama vista lateral derecha: haz clic para agregar marcador de daño"
                onClick={(e) => handleDiagramClick('Vista lateral derecha', e)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    const newMarker: DamageMarker = {
                      id: `dmg-${Date.now()}`,
                      number: damages.length + 1,
                      view: 'Vista lateral derecha',
                      xPercent: 55,
                      yPercent: 55,
                      zoneLabel: 'Puerta trasera derecha',
                      damageType: selectedDamageType,
                      note: customNote.trim() || `${selectedDamageType} en puerta trasera derecha.`,
                    };
                    persistDamages([...damages, newMarker]);
                    setActiveMarkerId(newMarker.id);
                  }
                }}
                className="relative w-full h-56 rounded bg-dark-surface-container-low border border-dark-outline-variant hover:border-dark-primary flex items-center justify-center cursor-crosshair overflow-hidden select-none transition-colors duration-state-change"
              >
                <svg
                  viewBox="0 0 360 180"
                  className="w-full h-full p-gutter-sm pointer-events-none"
                  aria-hidden="true"
                >
                  <line x1="16" y1="148" x2="344" y2="148" stroke="#30353D" strokeWidth="1.5" />
                  <path
                    d="M36 124 L30 100 Q32 82 54 78 L108 72 L148 40 L268 40 L314 78 L326 92 L326 124 L296 124 A26 26 0 0 0 244 124 L118 124 A26 26 0 0 0 66 124 Z"
                    fill="none"
                    stroke="#C2C6D0"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M116 74 L152 46 L202 46 L202 74 Z"
                    fill="none"
                    stroke="#8C919A"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M210 46 L262 46 L294 74 L210 74 Z"
                    fill="none"
                    stroke="#8C919A"
                    strokeWidth="1.5"
                  />
                  <line x1="204" y1="46" x2="204" y2="122" stroke="#8C919A" strokeWidth="1.5" />
                  <line x1="126" y1="74" x2="126" y2="122" stroke="#8C919A" strokeWidth="1.5" />
                  <circle cx="92" cy="124" r="22" fill="none" stroke="#C2C6D0" strokeWidth="2.5" />
                  <circle cx="92" cy="124" r="10" fill="none" stroke="#8C919A" strokeWidth="1.5" />
                  <circle cx="270" cy="124" r="22" fill="none" stroke="#C2C6D0" strokeWidth="2.5" />
                  <circle cx="270" cy="124" r="10" fill="none" stroke="#8C919A" strokeWidth="1.5" />
                </svg>

                {sideMarkers.map((marker) => {
                  const style = getMarkerStyle(marker.damageType);
                  const isSelected = activeMarkerId === marker.id;
                  return (
                    <button
                      key={marker.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveMarkerId(marker.id);
                      }}
                      aria-label={`Marcador ${marker.number}: ${marker.zoneLabel} (${marker.damageType})`}
                      style={{ top: `${marker.yPercent}%`, left: `${marker.xPercent}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full font-mono text-label-md border-2 border-dark-on-surface flex items-center justify-center transition-transform duration-state-change ${
                        style.pinClass
                      } ${isSelected ? 'scale-115 ring-2 ring-dark-primary' : ''}`}
                    >
                      {marker.number}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* BLOQUE 2: Selector rápido de tipo de daño + Nota + Foto de evidencia */}
        <section
          aria-labelledby="damage-selector-heading"
          className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2
              id="damage-selector-heading"
              className="font-title text-title-lg text-dark-on-surface"
            >
              Selector rápido de tipo de daño
            </h2>
            <span className="font-label text-label-sm text-accent shrink-0">
              Activo: {selectedDamageType}
            </span>
          </div>

          <div className="flex flex-wrap gap-gutter-sm" role="radiogroup" aria-label="Tipo de daño">
            {DAMAGE_TYPES.map((item) => {
              const active = selectedDamageType === item.type;
              return (
                <button
                  key={item.type}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedDamageType(item.type)}
                  className={`inline-flex items-center gap-gutter-xs min-h-12 px-gutter-md rounded border font-label text-label-md transition-colors duration-state-change ease-state-change ${
                    active
                      ? 'bg-dark-primary text-dark-on-primary border-dark-primary'
                      : 'bg-dark-surface-container-low text-dark-on-surface border-dark-outline-variant hover:border-dark-primary'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined ${active ? '' : 'text-accent'}`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span>{item.type}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-gutter-sm pt-gutter-sm border-t border-dark-outline-variant">
            <input
              type="text"
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="Nota opcional para el siguiente marcador (ej. Rayón de 10 cm)..."
              className="flex-1 min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-body text-body-md text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-dark-primary"
            />

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleAttachPhoto}
              className="hidden"
            />
            <button
              type="button"
              disabled={damages.length === 0}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-gutter-sm min-h-12 px-gutter-lg py-gutter-sm rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-label hover:border-dark-primary hover:bg-dark-surface-container-highest disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-state-change shrink-0"
            >
              <span className="material-symbols-outlined text-accent" aria-hidden="true">
                photo_camera
              </span>
              <span className="font-label text-label-md">Adjuntar foto</span>
            </button>
          </div>
        </section>

        {/* BLOQUE 3: Lista de hallazgos registrados */}
        <section aria-labelledby="findings-heading" className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 id="findings-heading" className="font-headline text-headline-md text-dark-on-surface">
              Hallazgos registrados
            </h2>
            <span className="font-label text-label-sm text-dark-on-surface-variant tabular-nums shrink-0">
              {damages.length} {damages.length === 1 ? 'hallazgo' : 'hallazgos'}
            </span>
          </div>

          {damages.length === 0 ? (
            <div className="rounded-md bg-dark-surface-container border border-dashed border-dark-outline-variant p-gutter-lg text-center font-body text-body-md text-dark-on-surface-variant">
              Sin daños registrados. Toca cualquier zona de los diagramas superiores para añadir un
              marcador numerado.
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-sm">
              {damages.map((finding) => {
                const style = getMarkerStyle(finding.damageType);
                const isSelected = activeMarkerId === finding.id;
                return (
                  <article
                    key={finding.id}
                    onClick={() => setActiveMarkerId(finding.id)}
                    className={`rounded-md bg-dark-surface-container border p-gutter-md flex items-center justify-between gap-gutter-md cursor-pointer transition-colors duration-state-change ${
                      isSelected ? 'border-dark-primary' : 'border-dark-outline-variant'
                    }`}
                  >
                    <div className="flex items-center gap-gutter-md min-w-0">
                      <span
                        className={`w-8 h-8 rounded-full font-mono text-label-md flex items-center justify-center shrink-0 ${style.pinClass}`}
                      >
                        {finding.number}
                      </span>

                      {finding.photoDataUrl ? (
                        <img
                          src={finding.photoDataUrl}
                          alt={`Evidencia marcador ${finding.number}`}
                          className="w-14 h-14 rounded object-cover border border-dark-outline-variant shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded bg-dark-surface-container-low border border-dark-outline-variant flex items-center justify-center shrink-0">
                          <span
                            className="material-symbols-outlined text-dark-outline"
                            aria-hidden="true"
                          >
                            image
                          </span>
                        </div>
                      )}

                      <div className="flex flex-col gap-gutter-xs min-w-0">
                        <div className="flex flex-wrap items-center gap-gutter-sm">
                          <span className="font-title text-title-lg text-dark-on-surface">
                            {finding.zoneLabel}
                          </span>
                          <span
                            className={`font-label text-label-sm px-gutter-sm py-gutter-xs rounded-sm bg-dark-surface-container-high border border-dark-outline-variant ${style.pillTextClass}`}
                          >
                            {finding.damageType}
                          </span>
                        </div>
                        <p className="font-body text-body-md text-dark-on-surface-variant text-pretty">
                          {finding.note}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteFinding(finding.id);
                      }}
                      aria-label={`Eliminar hallazgo ${finding.number}`}
                      className="inline-flex items-center justify-center w-12 h-12 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-error hover:border-dark-error transition-colors duration-state-change shrink-0"
                    >
                      <span className="material-symbols-outlined" aria-hidden="true">
                        delete
                      </span>
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Bottom Action Bar */}
      <footer className="mt-auto bg-dark-surface-container-low border-t border-dark-outline-variant">
        <div className="max-w-3xl mx-auto px-page-margin py-gutter-md flex flex-col gap-gutter-sm">
          {savedToast && (
            <span className="font-label text-label-sm text-success text-center">
              Inspección guardada en la orden #{initialOrder.orderNumber}
            </span>
          )}
          <button
            type="button"
            onClick={handleSaveAndContinue}
            className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-14 px-gutter-lg py-gutter-md rounded bg-dark-primary text-dark-on-primary font-label hover:bg-accent/90 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-on-surface transition-colors duration-state-change ease-state-change"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              verified
            </span>
            <span className="font-label text-label-lg">Guardar inspección y continuar a Orden</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
