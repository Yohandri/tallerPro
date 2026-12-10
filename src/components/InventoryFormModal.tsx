import { useState } from 'react';
import { useModalBackHandler } from '../hooks/useModalBackHandler';
import { getInventoryCategories } from '../services/storage';
import type { InventoryCategory, InventoryPart } from '../types/workshop';

interface InventoryFormModalProps {
  initialPart?: InventoryPart | null;
  onClose: () => void;
  onSave: (part: Omit<InventoryPart, 'id'> & { id?: string }) => void;
}

export function InventoryFormModal({
  initialPart,
  onClose,
  onSave,
}: InventoryFormModalProps) {
  useModalBackHandler(onClose);

  const [categories] = useState<string[]>(() => {
    const stored = getInventoryCategories();
    if (initialPart?.category && !stored.includes(initialPart.category)) {
      return [initialPart.category, ...stored];
    }
    return stored;
  });
  const [sku, setSku] = useState(initialPart?.sku ?? '');
  const [name, setName] = useState(initialPart?.name ?? '');
  const [brand, setBrand] = useState(initialPart?.brand ?? '');
  const [shelf, setShelf] = useState(initialPart?.shelf ?? 'Estante A-01');
  const [category, setCategory] = useState<InventoryCategory>(
    () => initialPart?.category ?? categories[0] ?? 'Filtros'
  );
  const [unitLabel, setUnitLabel] = useState(initialPart?.unitLabel ?? 'pieza');
  const [unitPrice, setUnitPrice] = useState(String(initialPart?.unitPrice ?? 25));
  const [stock, setStock] = useState(String(initialPart?.stock ?? 6));
  const [minStock, setMinStock] = useState(String(initialPart?.minStock ?? 4));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sku.trim() || !name.trim()) return;
    onSave({
      id: initialPart?.id,
      sku: sku.trim().toUpperCase(),
      name: name.trim(),
      brand: brand.trim() || 'OEM',
      shelf: shelf.trim() || 'Estante A-01',
      category,
      unitLabel: unitLabel.trim() || 'pieza',
      unitPrice: Math.max(0, Number(unitPrice) || 0),
      stock: Math.max(0, Number(stock) || 0),
      minStock: Math.max(0, Number(minStock) || 0),
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inv-modal-title"
      className="fixed inset-0 z-50 bg-dark-surface-container-lowest/85 flex items-center justify-center p-gutter-md overflow-y-auto"
    >
      <div className="w-full max-w-xl rounded-xl bg-dark-surface border border-dark-outline-variant overflow-hidden">
        <div className="bg-dark-surface-container-low border-b border-dark-outline-variant px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md">
          <h2 id="inv-modal-title" className="font-title text-title-lg text-dark-on-surface">
            {initialPart ? 'Editar Repuesto' : 'Ingresar Repuesto al Inventario'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="inline-flex items-center justify-center w-10 h-10 rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:border-dark-primary transition-colors"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-gutter-lg flex flex-col gap-gutter-md">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="inv-sku" className="font-label text-label-md text-dark-on-surface">
                Código SKU *
              </label>
              <input
                id="inv-sku"
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value.toUpperCase())}
                placeholder="Ej. FIL-90915-TOY"
                className="w-full min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-mono text-mono-md uppercase text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-dark-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="inv-cat" className="font-label text-label-md text-dark-on-surface">
                Categoría
              </label>
              <select
                id="inv-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as InventoryCategory)}
                className="w-full min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-body text-body-md text-dark-on-surface focus:outline-none focus:border-dark-primary"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="inv-name" className="font-label text-label-md text-dark-on-surface">
              Nombre del repuesto *
            </label>
            <input
              id="inv-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Pastillas de Freno Delanteras"
              className="w-full min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-body text-body-lg text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-dark-primary"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="inv-brand" className="font-label text-label-md text-dark-on-surface">
                Marca
              </label>
              <input
                id="inv-brand"
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Ej. Brembo"
                className="w-full min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-body text-body-md text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-dark-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="inv-shelf" className="font-label text-label-md text-dark-on-surface">
                Ubicación / Estante
              </label>
              <input
                id="inv-shelf"
                type="text"
                value={shelf}
                onChange={(e) => setShelf(e.target.value)}
                placeholder="Ej. Estante B-12"
                className="w-full min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-body text-body-md text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-dark-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="inv-unit" className="font-label text-label-md text-dark-on-surface">
                Unidad
              </label>
              <input
                id="inv-unit"
                type="text"
                value={unitLabel}
                onChange={(e) => setUnitLabel(e.target.value)}
                placeholder="pieza / juego"
                className="w-full min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-body text-body-md text-dark-on-surface focus:outline-none focus:border-dark-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="inv-price" className="font-label text-label-md text-dark-on-surface">
                Precio (USD $)
              </label>
              <input
                id="inv-price"
                type="number"
                min={0}
                step="0.5"
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                className="w-full min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-mono text-mono-md text-dark-on-surface tabular-nums focus:outline-none focus:border-dark-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="inv-stock" className="font-label text-label-md text-dark-on-surface">
                Stock actual
              </label>
              <input
                id="inv-stock"
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-mono text-mono-md text-dark-on-surface tabular-nums focus:outline-none focus:border-dark-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="inv-min" className="font-label text-label-md text-dark-on-surface">
                Stock mínimo alerta
              </label>
              <input
                id="inv-min"
                type="number"
                min={0}
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-full min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-mono text-mono-md text-dark-on-surface tabular-nums focus:outline-none focus:border-dark-primary"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-dark-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="min-h-12 px-gutter-md rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-label text-label-md hover:bg-dark-surface-container-highest transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-12 px-gutter-lg rounded bg-dark-primary text-dark-on-primary font-label text-label-md hover:bg-accent/90 active:scale-[0.99] transition-colors"
            >
              {initialPart ? 'Guardar cambios' : 'Agregar repuesto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
