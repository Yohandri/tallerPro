import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DualPrice } from '../components/DualPrice';
import { ServiceFormModal } from '../components/ServiceFormModal';
import {
  getServiceCategories,
  getServices,
  toggleServiceActive,
  upsertService,
} from '../services/storage';
import type { ServiceCategory, ServiceItem } from '../types/workshop';

export function ServicesCatalogPage() {
  const [services, setServices] = useState<ServiceItem[]>(() => getServices());
  const [categories] = useState<string[]>(() => getServiceCategories());
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ServiceCategory>('all');
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [showModal, setShowModal] = useState(false);

  const categoryFilters = useMemo(() => ['all', ...categories], [categories]);

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return services.filter((srv) => {
      const matchesCat = categoryFilter === 'all' || srv.category === categoryFilter;
      const matchesQuery =
        !q ||
        srv.name.toLowerCase().includes(q) ||
        srv.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [services, searchQuery, categoryFilter]);

  const activeCount = useMemo(
    () => services.filter((s) => s.active).length,
    [services]
  );

  const handleToggle = (serviceId: string) => {
    setServices(toggleServiceActive(serviceId));
  };

  const handleSaveService = (payload: Omit<ServiceItem, 'id'> & { id?: string }) => {
    setServices(upsertService(payload));
    setShowModal(false);
    setEditingService(null);
  };

  return (
    <div className="min-h-full flex flex-col bg-dark-surface">
      {/* Sticky Contextual Header */}
      <header className="sticky top-0 z-10 bg-dark-surface-container-low border-b border-dark-outline-variant">
        <div className="max-w-4xl mx-auto px-page-margin py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <Link
              to="/dashboard"
              aria-label="Volver al panel de control"
              className="inline-flex items-center justify-center w-12 h-12 rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:border-dark-primary hover:bg-dark-surface-container-highest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary transition-colors duration-state-change ease-state-change shrink-0"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                arrow_back
              </span>
            </Link>
            <div className="flex flex-col">
              <h1 className="font-title text-title-lg text-dark-on-surface leading-none">
                Servicios del Taller
              </h1>
              <span className="font-label text-label-sm text-dark-on-surface-variant mt-1">
                Catálogo activo en recepción ·{' '}
                <span className="text-accent tabular-nums">
                  {activeCount} de {services.length} activos
                </span>
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingService(null);
              setShowModal(true);
            }}
            className="inline-flex items-center justify-center gap-gutter-xs min-h-12 px-gutter-md py-gutter-sm rounded bg-dark-primary text-dark-on-primary font-label hover:bg-accent/90 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-on-surface transition-colors duration-state-change ease-state-change shrink-0"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              add
            </span>
            <span className="font-label text-label-md">Crear Nuevo Servicio</span>
          </button>
        </div>
      </header>

      {/* Main Catalog Workspace */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
        {/* Search + Category Filters */}
        <section aria-label="Búsqueda y filtros de servicios" className="flex flex-col gap-gutter-md">
          <form
            role="search"
            onSubmit={(e) => e.preventDefault()}
            className="flex items-center gap-gutter-sm w-full min-h-14 px-gutter-md rounded-md bg-dark-surface-container-low border border-dark-outline-variant focus-within:border-dark-primary focus-within:ring-2 focus-within:ring-dark-primary/30 transition-colors duration-state-change ease-state-change"
          >
            <span className="material-symbols-outlined text-accent shrink-0" aria-hidden="true">
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Buscar servicio por nombre o categoría"
              placeholder="Buscar servicio (ej. Aceite, Frenos, OBD2)..."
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
                  {cat === 'all' ? `Todas (${services.length})` : cat}
                </button>
              );
            })}
          </div>
        </section>

        {/* Services Management List */}
        <section aria-label="Lista de gestión de servicios" className="flex flex-col gap-gutter-sm">
          {filteredServices.length === 0 ? (
            <div className="rounded-md bg-dark-surface-container border border-dark-outline-variant p-gutter-lg text-center font-body text-body-md text-dark-on-surface-variant">
              No se encontraron servicios con los filtros seleccionados.
            </div>
          ) : (
            filteredServices.map((srv) => (
              <article
                key={srv.id}
                className={`rounded-md border border-dark-outline-variant p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md transition-opacity duration-state-change ${
                  srv.active
                    ? 'bg-dark-surface-container'
                    : 'bg-dark-surface-container-low opacity-75'
                }`}
              >
                <div className="flex items-center gap-gutter-md min-w-0">
                  <div className="w-12 h-12 rounded bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center shrink-0">
                    <span
                      className={`material-symbols-outlined ${
                        srv.active ? 'text-accent' : 'text-dark-on-surface-variant'
                      }`}
                      aria-hidden="true"
                    >
                      {srv.icon}
                    </span>
                  </div>

                  <div className="flex flex-col gap-gutter-xs min-w-0">
                    <div className="flex flex-wrap items-center gap-gutter-sm">
                      <h2 className="font-title text-title-lg text-dark-on-surface">{srv.name}</h2>
                      {!srv.active && (
                        <span className="px-gutter-sm py-gutter-xs rounded-sm bg-dark-surface-container-highest border border-dark-outline-variant font-label text-label-sm text-dark-on-surface-variant">
                          Inactivo
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-gutter-md">
                      <span
                        className={`font-label text-label-sm ${
                          srv.active ? 'text-accent' : 'text-dark-on-surface-variant'
                        }`}
                      >
                        {srv.category}
                      </span>
                      <span className="font-mono text-mono-md text-dark-on-surface-variant tabular-nums">
                        {srv.durationMinutes} min
                      </span>
                      <DualPrice
                        amountUsd={srv.price}
                        layout="inline"
                        showUsdSuffix
                        usdClassName={`font-mono text-mono-md tabular-nums ${
                          srv.active ? 'text-dark-on-surface' : 'text-dark-on-surface-variant'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-gutter-md shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingService(srv);
                      setShowModal(true);
                    }}
                    aria-label={`Editar ${srv.name}`}
                    className="inline-flex items-center justify-center w-11 h-11 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface hover:border-dark-primary transition-colors duration-state-change"
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      edit
                    </span>
                  </button>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={srv.active}
                    aria-label={`Disponibilidad ${srv.name}`}
                    onClick={() => handleToggle(srv.id)}
                    className={`relative inline-flex items-center w-16 h-9 rounded-full p-1 transition-colors duration-state-change cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary ${
                      srv.active
                        ? 'bg-dark-primary'
                        : 'bg-dark-surface-container-highest border border-dark-outline-variant'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-full transition-transform duration-state-change ${
                        srv.active
                          ? 'bg-dark-on-surface translate-x-7'
                          : 'bg-dark-on-surface-variant translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </article>
            ))
          )}
        </section>
      </main>

      {showModal && (
        <ServiceFormModal
          initialService={editingService}
          onClose={() => {
            setShowModal(false);
            setEditingService(null);
          }}
          onSave={handleSaveService}
        />
      )}
    </div>
  );
}
