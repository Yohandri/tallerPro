import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DualPrice } from '../components/DualPrice';
import { InventoryFormModal } from '../components/InventoryFormModal';
import {
  adjustInventoryStock,
  deleteInventoryPart,
  getInventory,
  getInventoryCategories,
  upsertInventoryPart,
} from '../services/storage';
import type { InventoryCategory, InventoryPart } from '../types/workshop';

export function InventoryPage() {
  const [parts, setParts] = useState<InventoryPart[]>(() => getInventory());
  const [categories] = useState<string[]>(() => getInventoryCategories());
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | InventoryCategory>('all');
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [editingPart, setEditingPart] = useState<InventoryPart | null>(null);
  const [showModal, setShowModal] = useState(false);

  const categoryFilters = useMemo(() => ['all', ...categories], [categories]);

  // Sync stock if parts were deducted from an active Work Order
  useEffect(() => {
    const sync = () => setParts(getInventory());
    window.addEventListener('focus', sync);
    return () => window.removeEventListener('focus', sync);
  }, []);

  const totalUnits = useMemo(() => parts.reduce((sum, p) => sum + p.stock, 0), [parts]);
  const lowStockCount = useMemo(
    () => parts.filter((p) => p.stock <= p.minStock).length,
    [parts]
  );

  const filteredParts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return parts.filter((part) => {
      const matchesCat = categoryFilter === 'all' || part.category === categoryFilter;
      const matchesLow = !onlyLowStock || part.stock <= part.minStock;
      const matchesQuery =
        !q ||
        part.sku.toLowerCase().includes(q) ||
        part.name.toLowerCase().includes(q) ||
        part.brand.toLowerCase().includes(q) ||
        part.shelf.toLowerCase().includes(q);
      return matchesCat && matchesLow && matchesQuery;
    });
  }, [parts, searchQuery, categoryFilter, onlyLowStock]);

  const handleAdjust = (partId: string, delta: number) => {
    setParts(adjustInventoryStock(partId, delta));
  };

  const handleSavePart = (payload: Omit<InventoryPart, 'id'> & { id?: string }) => {
    setParts(upsertInventoryPart(payload));
    setShowModal(false);
    setEditingPart(null);
  };

  const handleDeletePart = (partId: string) => {
    setParts(deleteInventoryPart(partId));
  };

  return (
    <div className="min-h-full flex flex-col bg-dark-surface">
      {/* Top App Bar */}
      <header className="sticky top-0 z-10 bg-dark-surface-container-low border-b border-dark-outline-variant">
        <div className="max-w-4xl mx-auto px-page-margin py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <Link
              to="/dashboard"
              aria-label="Volver al panel de control"
              className="inline-flex items-center justify-center w-12 h-12 rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:border-dark-primary hover:bg-dark-surface-container-highest transition-colors duration-state-change shrink-0"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                arrow_back
              </span>
            </Link>
            <div className="flex flex-col">
              <h1 className="font-title text-title-lg text-dark-on-surface leading-none">
                Inventario de Repuestos
              </h1>
              <span className="font-label text-label-sm text-dark-on-surface-variant mt-1">
                Control de almacén y descuento automático en órdenes
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingPart(null);
              setShowModal(true);
            }}
            className="inline-flex items-center justify-center gap-gutter-xs min-h-12 px-gutter-md py-gutter-sm rounded bg-dark-primary text-dark-on-primary font-label hover:bg-accent/90 active:scale-[0.99] transition-colors duration-state-change shrink-0"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              add
            </span>
            <span className="font-label text-label-md">Ingresar Repuesto</span>
          </button>
        </div>
      </header>

      {/* Main Inventory Workspace */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
        {/* Top Metrics Row */}
        <section
          aria-label="Métricas de inventario"
          className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md"
        >
          <article className="rounded-md bg-dark-surface-container border border-dark-outline-variant p-gutter-md flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-dark-on-surface-variant">
                Total en almacén ({parts.length} SKUs)
              </span>
              <span className="font-display text-display-md-mobile text-dark-on-surface tabular-nums">
                {totalUnits} uds.
              </span>
            </div>
            <div className="w-12 h-12 rounded bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-accent" aria-hidden="true">
                inventory_2
              </span>
            </div>
          </article>

          <button
            type="button"
            onClick={() => setOnlyLowStock((v) => !v)}
            className={`text-left rounded-md bg-dark-surface-container border p-gutter-md flex items-center justify-between gap-gutter-md transition-colors duration-state-change ${
              onlyLowStock ? 'border-dark-error ring-2 ring-dark-error/30' : 'border-warning'
            }`}
          >
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-warning">
                Stock bajo · {onlyLowStock ? 'Mostrando solo alertas' : 'Toca para filtrar'}
              </span>
              <span className="font-display text-display-md-mobile text-dark-error tabular-nums">
                {lowStockCount}
              </span>
            </div>
            <div className="w-12 h-12 rounded bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-warning" aria-hidden="true">
                warning
              </span>
            </div>
          </button>
        </section>

        {/* Search + Category Filters */}
        <section aria-label="Búsqueda y filtros de repuestos" className="flex flex-col gap-gutter-md">
          <form
            role="search"
            onSubmit={(e) => e.preventDefault()}
            className="flex items-center gap-gutter-sm w-full min-h-14 px-gutter-md rounded-md bg-dark-surface-container-low border border-dark-outline-variant focus-within:border-dark-primary focus-within:ring-2 focus-within:ring-dark-primary/30 transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-accent shrink-0" aria-hidden="true">
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Buscar por código SKU o nombre"
              placeholder="Buscar por código SKU, marca, estante o nombre..."
              className="w-full bg-transparent border-none font-body text-body-lg text-dark-on-surface placeholder:text-dark-outline focus:outline-none p-0"
            />
          </form>

          <div className="flex flex-wrap items-center gap-gutter-xs" role="tablist">
            {categoryFilters.map((cat) => {
              const selected = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setCategoryFilter(cat)}
                  className={`min-h-11 px-gutter-md rounded-full font-label text-label-sm transition-colors duration-state-change ${
                    selected
                      ? 'bg-dark-primary text-dark-on-primary'
                      : 'bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  {cat === 'all' ? `Todas (${parts.length})` : cat}
                </button>
              );
            })}
          </div>
        </section>

        {/* Tactile Parts List */}
        <section aria-label="Lista de repuestos" className="flex flex-col gap-gutter-sm">
          {filteredParts.length === 0 ? (
            <div className="rounded-md bg-dark-surface-container border border-dark-outline-variant p-gutter-lg text-center font-body text-body-md text-dark-on-surface-variant">
              No se encontraron repuestos con los filtros actuales.
            </div>
          ) : (
            filteredParts.map((part) => {
              const isLow = part.stock <= part.minStock;
              const isEmpty = part.stock === 0;
              return (
                <article
                  key={part.id}
                  className={`rounded-md bg-dark-surface-container border p-gutter-md flex flex-col md:flex-row md:items-center justify-between gap-gutter-md ${
                    isLow ? 'border-dark-error' : 'border-dark-outline-variant'
                  }`}
                >
                  <div className="flex flex-col gap-gutter-xs min-w-0">
                    <div className="flex flex-wrap items-center gap-gutter-sm">
                      <span className="font-mono text-mono-md text-accent px-gutter-sm py-gutter-xs rounded-sm bg-dark-surface-container-low border border-dark-outline-variant tabular-nums">
                        {part.sku}
                      </span>
                      <h2 className="font-title text-title-lg text-dark-on-surface">{part.name}</h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-gutter-md">
                      <span className="font-body text-body-md text-dark-on-surface-variant">
                        Marca: {part.brand}
                      </span>
                      <span className="font-body text-body-md text-dark-on-surface-variant">
                        {part.shelf}
                      </span>
                      <DualPrice
                        amountUsd={part.unitPrice}
                        layout="inline"
                        showUsdSuffix
                        usdClassName="font-mono text-mono-md text-dark-on-surface tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between md:justify-end gap-gutter-sm shrink-0">
                    <span
                      className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-dark-surface-container-high border ${
                        isLow ? 'border-dark-error' : 'border-dark-outline-variant'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${isLow ? 'bg-dark-error' : 'bg-success'}`}
                        aria-hidden="true"
                      />
                      <span
                        className={`font-label text-label-sm tabular-nums ${
                          isLow ? 'text-dark-error' : 'text-success'
                        }`}
                      >
                        {isEmpty
                          ? 'Agotado'
                          : isLow
                          ? `${part.stock} disp. · Bajo`
                          : `${part.stock} disp.`}
                      </span>
                    </span>

                    {/* Quick + / - Stock Controls */}
                    <div className="flex items-center gap-gutter-xs">
                      <button
                        type="button"
                        onClick={() => handleAdjust(part.id, -1)}
                        disabled={part.stock <= 0}
                        aria-label={`Restar stock ${part.name}`}
                        className="inline-flex items-center justify-center w-11 h-11 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface hover:border-dark-primary disabled:opacity-40 transition-colors"
                      >
                        <span className="material-symbols-outlined" aria-hidden="true">
                          remove
                        </span>
                      </button>
                      <span className="w-10 text-center font-mono text-mono-md text-dark-on-surface tabular-nums">
                        {part.stock}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAdjust(part.id, 1)}
                        aria-label={`Sumar stock ${part.name}`}
                        className="inline-flex items-center justify-center w-11 h-11 rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:border-dark-primary transition-colors"
                      >
                        <span className="material-symbols-outlined text-accent" aria-hidden="true">
                          add
                        </span>
                      </button>
                    </div>

                    {/* Edit & Delete */}
                    <div className="flex items-center gap-gutter-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPart(part);
                          setShowModal(true);
                        }}
                        aria-label={`Editar ${part.name}`}
                        className="inline-flex items-center justify-center w-11 h-11 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface hover:border-dark-primary transition-colors"
                      >
                        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                          edit
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePart(part.id)}
                        aria-label={`Eliminar ${part.name}`}
                        className="inline-flex items-center justify-center w-11 h-11 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-error hover:border-dark-error transition-colors"
                      >
                        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                          delete
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </section>
      </main>

      {showModal && (
        <InventoryFormModal
          initialPart={editingPart}
          onClose={() => {
            setShowModal(false);
            setEditingPart(null);
          }}
          onSave={handleSavePart}
        />
      )}
    </div>
  );
}
