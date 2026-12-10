import { useState } from 'react';
import { useModalBackHandler } from '../hooks/useModalBackHandler';
import { getServiceCategories } from '../services/storage';
import type { ServiceCategory, ServiceItem } from '../types/workshop';

interface ServiceFormModalProps {
  initialService?: ServiceItem | null;
  onClose: () => void;
  onSave: (service: Omit<ServiceItem, 'id'> & { id?: string }) => void;
}

const ICON_OPTIONS = [
  { icon: 'oil_barrel', label: 'Aceite' },
  { icon: 'tire_repair', label: 'Llantas' },
  { icon: 'disc_full', label: 'Frenos' },
  { icon: 'troubleshoot', label: 'Escáner' },
  { icon: 'build', label: 'Mecánica' },
  { icon: 'ac_unit', label: 'Clima' },
  { icon: 'electric_car', label: 'ADAS' },
  { icon: 'battery_charging_full', label: 'Batería' },
];

export function ServiceFormModal({
  initialService,
  onClose,
  onSave,
}: ServiceFormModalProps) {
  useModalBackHandler(onClose);

  const [categories] = useState<string[]>(() => {
    const stored = getServiceCategories();
    if (initialService?.category && !stored.includes(initialService.category)) {
      return [initialService.category, ...stored];
    }
    return stored;
  });
  const [name, setName] = useState(initialService?.name ?? '');
  const [category, setCategory] = useState<ServiceCategory>(
    () => initialService?.category ?? categories[0] ?? 'Mantenimiento'
  );
  const [durationMinutes, setDurationMinutes] = useState(
    String(initialService?.durationMinutes ?? 45)
  );
  const [price, setPrice] = useState(String(initialService?.price ?? 40));
  const [icon, setIcon] = useState(initialService?.icon ?? 'build');
  const [active, setActive] = useState(initialService?.active ?? true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      id: initialService?.id,
      name: name.trim(),
      category,
      durationMinutes: Math.max(5, Number(durationMinutes) || 30),
      price: Math.max(0, Number(price) || 0),
      icon,
      active,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-modal-title"
      className="fixed inset-0 z-50 bg-dark-surface-container-lowest/85 flex items-center justify-center p-gutter-md"
    >
      <div className="w-full max-w-lg rounded-xl bg-dark-surface border border-dark-outline-variant overflow-hidden">
        <div className="bg-dark-surface-container-low border-b border-dark-outline-variant px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md">
          <h2 id="service-modal-title" className="font-title text-title-lg text-dark-on-surface">
            {initialService ? 'Editar Servicio' : 'Crear Nuevo Servicio'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="inline-flex items-center justify-center w-10 h-10 rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:border-dark-primary transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="srv-name" className="font-label text-label-md text-dark-on-surface">
              Nombre del servicio *
            </label>
            <input
              id="srv-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Cambio de Batería 12V"
              className="w-full min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-body text-body-lg text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-dark-primary focus:ring-2 focus:ring-dark-primary/30"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs sm:col-span-3">
              <label htmlFor="srv-category" className="font-label text-label-md text-dark-on-surface">
                Categoría
              </label>
              <select
                id="srv-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ServiceCategory)}
                className="w-full min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-body text-body-md text-dark-on-surface focus:outline-none focus:border-dark-primary"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="srv-duration" className="font-label text-label-md text-dark-on-surface">
                Duración (min)
              </label>
              <input
                id="srv-duration"
                type="number"
                min={5}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="w-full min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-mono text-mono-md text-dark-on-surface tabular-nums focus:outline-none focus:border-dark-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs sm:col-span-2">
              <label htmlFor="srv-price" className="font-label text-label-md text-dark-on-surface">
                Precio base (USD $)
              </label>
              <input
                id="srv-price"
                type="number"
                min={0}
                step="0.5"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-mono text-mono-md text-dark-on-surface tabular-nums focus:outline-none focus:border-dark-primary"
              />
            </div>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-dark-on-surface">Ícono</span>
            <div className="grid grid-cols-4 gap-gutter-xs">
              {ICON_OPTIONS.map((opt) => (
                <button
                  key={opt.icon}
                  type="button"
                  onClick={() => setIcon(opt.icon)}
                  className={`min-h-12 rounded-md border flex flex-col items-center justify-center gap-0.5 transition-colors duration-state-change ${
                    icon === opt.icon
                      ? 'bg-dark-surface-container-high border-dark-primary text-accent'
                      : 'bg-dark-surface-container-low border-dark-outline-variant text-dark-on-surface-variant hover:border-dark-primary'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {opt.icon}
                  </span>
                  <span className="font-label text-[11px]">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-md bg-dark-surface-container border border-dark-outline-variant p-gutter-md">
            <div className="flex flex-col">
              <span className="font-label text-label-md text-dark-on-surface">
                Activo en recepción
              </span>
              <span className="font-body text-body-md text-dark-on-surface-variant">
                Visible para seleccionar al ingresar vehículos
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={active}
              onClick={() => setActive((v) => !v)}
              className={`relative inline-flex items-center w-16 h-9 rounded-full p-1 transition-colors duration-state-change cursor-pointer ${
                active
                  ? 'bg-dark-primary'
                  : 'bg-dark-surface-container-highest border border-dark-outline-variant'
              }`}
            >
              <span
                className={`w-7 h-7 rounded-full transition-transform duration-state-change ${
                  active
                    ? 'bg-dark-on-surface translate-x-7'
                    : 'bg-dark-on-surface-variant translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-dark-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="min-h-12 px-gutter-md rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-label text-label-md hover:bg-dark-surface-container-highest transition-colors duration-state-change"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-12 px-gutter-lg rounded bg-dark-primary text-dark-on-primary font-label text-label-md hover:bg-accent/90 active:scale-[0.99] transition-colors duration-state-change"
            >
              {initialService ? 'Guardar cambios' : 'Crear servicio'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
