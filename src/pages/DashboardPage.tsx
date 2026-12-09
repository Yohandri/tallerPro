import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  advanceWorkOrderStage,
  getDeliveredTodayCount,
  getWorkOrders,
} from '../services/storage';
import type { OrderStage, WorkOrder } from '../types/workshop';

interface StageColumnMeta {
  key: OrderStage;
  title: string;
  dotClass: string;
  badgeTextClass: string;
  barClass: string;
  hoverBorderClass: string;
  nextActionLabel: string;
}

const STAGE_COLUMNS: StageColumnMeta[] = [
  {
    key: 'recepcion',
    title: 'En Recepción',
    dotClass: 'bg-dark-outline',
    badgeTextClass: 'text-dark-on-surface-variant',
    barClass: 'bg-dark-primary',
    hoverBorderClass: 'hover:border-dark-primary',
    nextActionLabel: 'Pasar a Diagnóstico',
  },
  {
    key: 'diagnostico',
    title: 'En Diagnóstico',
    dotClass: 'bg-warning',
    badgeTextClass: 'text-warning',
    barClass: 'bg-warning',
    hoverBorderClass: 'hover:border-dark-primary',
    nextActionLabel: 'Aprobar y Reparar',
  },
  {
    key: 'reparacion',
    title: 'En Reparación',
    dotClass: 'bg-accent',
    badgeTextClass: 'text-accent',
    barClass: 'bg-dark-primary',
    hoverBorderClass: 'hover:border-dark-primary',
    nextActionLabel: 'Marcar Listo',
  },
  {
    key: 'entrega',
    title: 'Listo para Entrega',
    dotClass: 'bg-success',
    badgeTextClass: 'text-success',
    barClass: 'bg-success',
    hoverBorderClass: 'hover:border-success',
    nextActionLabel: 'Confirmar Entrega',
  },
];

export function DashboardPage() {
  const [orders, setOrders] = useState<WorkOrder[]>(() => getWorkOrders());
  const [deliveredToday, setDeliveredToday] = useState<number>(() =>
    getDeliveredTodayCount()
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<OrderStage | 'all'>('all');

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (!q) return true;
      return (
        order.plate.toLowerCase().includes(q) ||
        order.vehicleTitle.toLowerCase().includes(q) ||
        order.summary.toLowerCase().includes(q) ||
        order.technicianName.toLowerCase().includes(q) ||
        order.ownerName.toLowerCase().includes(q)
      );
    });
  }, [orders, searchQuery]);

  const visibleColumns = useMemo(
    () =>
      stageFilter === 'all'
        ? STAGE_COLUMNS
        : STAGE_COLUMNS.filter((c) => c.key === stageFilter),
    [stageFilter]
  );

  const kpis = useMemo(() => {
    const waitingApproval = orders.filter((o) => o.stage === 'diagnostico').length;
    const readyForDelivery = orders.filter((o) => o.stage === 'entrega').length;
    return {
      totalInWorkshop: orders.length,
      waitingApproval,
      readyForDelivery,
      deliveredToday,
    };
  }, [orders, deliveredToday]);

  const handleAdvanceOrder = (orderId: string) => {
    const result = advanceWorkOrderStage(orderId);
    setOrders(result.orders);
    setDeliveredToday(result.deliveredToday);
  };

  return (
    <div className="min-h-full flex flex-col bg-dark-surface">
      {/* Contextual Top Bar */}
      <header className="sticky top-0 z-10 bg-dark-surface-container-low border-b border-dark-outline-variant">
        <div className="max-w-7xl mx-auto px-page-margin py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-col">
            <h1 className="font-title text-title-lg text-dark-on-surface leading-none">
              Control del Taller
            </h1>
            <span className="font-label text-label-sm text-dark-on-surface-variant mt-1">
              Dashboard operativo en tiempo real
            </span>
          </div>

          {/* Global Search */}
          <form
            role="search"
            onSubmit={(e) => e.preventDefault()}
            className="order-3 lg:order-2 w-full lg:w-96 flex items-center gap-gutter-sm min-h-12 px-gutter-md rounded-md bg-dark-surface-container border border-dark-outline-variant focus-within:border-dark-primary focus-within:ring-2 focus-within:ring-dark-primary/30 transition-colors duration-state-change ease-state-change"
          >
            <span className="material-symbols-outlined text-accent shrink-0" aria-hidden="true">
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Buscar vehículo, placa o mecánico"
              placeholder="Buscar placa, modelo o falla..."
              className="w-full bg-transparent border-none font-body text-body-md text-dark-on-surface placeholder:text-dark-outline focus:outline-none p-0"
            />
          </form>

          {/* Primary CTA */}
          <div className="order-2 lg:order-3 flex items-center gap-gutter-md shrink-0">
            <Link
              to="/recepcion"
              className="inline-flex items-center justify-center gap-gutter-xs min-h-12 px-gutter-md py-gutter-sm rounded bg-dark-primary text-dark-on-primary font-label hover:bg-accent/90 active:scale-[0.99] transition-colors duration-state-change ease-state-change shrink-0"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                add
              </span>
              <span className="font-label text-label-md">Nueva Recepción</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Dashboard Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
        {/* KPIs Row */}
        <section
          aria-label="Métricas rápidas del taller"
          className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md"
        >
          <article className="rounded-md bg-dark-surface-container border border-dark-outline-variant p-gutter-md flex items-center justify-between gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-dark-on-surface-variant">
                Autos en taller
              </span>
              <span className="font-display text-display-md-mobile text-dark-on-surface tabular-nums">
                {kpis.totalInWorkshop}
              </span>
            </div>
            <div className="w-11 h-11 rounded bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-accent" aria-hidden="true">
                garage
              </span>
            </div>
          </article>

          <article className="rounded-md bg-dark-surface-container border border-dark-outline-variant p-gutter-md flex items-center justify-between gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-dark-on-surface-variant">
                Esperando aprobación
              </span>
              <span className="font-display text-display-md-mobile text-warning tabular-nums">
                {kpis.waitingApproval}
              </span>
            </div>
            <div className="w-11 h-11 rounded bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-warning" aria-hidden="true">
                pending_actions
              </span>
            </div>
          </article>

          <article className="rounded-md bg-dark-surface-container border border-dark-outline-variant p-gutter-md flex items-center justify-between gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-dark-on-surface-variant">
                Listos para entrega
              </span>
              <span className="font-display text-display-md-mobile text-success tabular-nums">
                {kpis.readyForDelivery}
              </span>
            </div>
            <div className="w-11 h-11 rounded bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-success" aria-hidden="true">
                check_circle
              </span>
            </div>
          </article>

          <article className="rounded-md bg-dark-surface-container border border-dark-outline-variant p-gutter-md flex items-center justify-between gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-dark-on-surface-variant">
                Entregados hoy
              </span>
              <span className="font-display text-display-md-mobile text-dark-on-surface tabular-nums">
                {kpis.deliveredToday}
              </span>
            </div>
            <div className="w-11 h-11 rounded bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center shrink-0">
              <span
                className="material-symbols-outlined text-dark-on-surface-variant"
                aria-hidden="true"
              >
                task_alt
              </span>
            </div>
          </article>
        </section>

        {/* Stage Filter Bar */}
        <section
          aria-label="Filtro de etapas"
          className="flex flex-wrap items-center justify-between gap-gutter-md"
        >
          <h2 className="font-headline text-headline-md text-dark-on-surface">
            Tablero de estado operativo
          </h2>
          <div className="flex flex-wrap items-center gap-gutter-xs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={stageFilter === 'all'}
              onClick={() => setStageFilter('all')}
              className={`min-h-10 px-gutter-md rounded-full font-label text-label-sm transition-colors duration-state-change ${
                stageFilter === 'all'
                  ? 'bg-dark-primary text-dark-on-primary'
                  : 'bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface'
              }`}
            >
              Todas ({filteredOrders.length})
            </button>
            {STAGE_COLUMNS.map((col) => (
              <button
                key={col.key}
                type="button"
                role="tab"
                aria-selected={stageFilter === col.key}
                onClick={() => setStageFilter(col.key)}
                className={`min-h-10 px-gutter-md rounded-full font-label text-label-sm transition-colors duration-state-change ${
                  stageFilter === col.key
                    ? 'bg-dark-primary text-dark-on-primary'
                    : 'bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
              >
                {col.title}
              </button>
            ))}
          </div>
        </section>

        {/* 4-Column Status Board */}
        <section
          aria-label="Columnas de estado"
          className={`grid grid-cols-1 gap-gutter-md items-start ${
            stageFilter === 'all' ? 'md:grid-cols-2 xl:grid-cols-4' : 'max-w-2xl'
          }`}
        >
          {visibleColumns.map((col) => {
            const colOrders = filteredOrders.filter((o) => o.stage === col.key);
            return (
              <div
                key={col.key}
                className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-md"
              >
                <div className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-dark-outline-variant">
                  <div className="flex items-center gap-gutter-sm">
                    <span className={`w-2.5 h-2.5 rounded-full ${col.dotClass}`} aria-hidden="true" />
                    <h3 className="font-title text-title-lg text-dark-on-surface">{col.title}</h3>
                  </div>
                  <span
                    className={`font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full bg-dark-surface-container-high tabular-nums ${col.badgeTextClass}`}
                  >
                    {colOrders.length}
                  </span>
                </div>

                {colOrders.length === 0 ? (
                  <div className="rounded-md bg-dark-surface-container/60 border border-dashed border-dark-outline-variant p-gutter-md text-center font-body text-body-md text-dark-outline">
                    Sin vehículos en esta etapa
                  </div>
                ) : (
                  colOrders.map((order) => {
                    const progressPct = Math.max(
                      8,
                      Math.round((order.completedTasks / Math.max(1, order.totalTasks)) * 100)
                    );
                    const isFeatured = Boolean(order.featured && order.stage === 'reparacion');

                    return (
                      <article
                        key={order.id}
                        className={`rounded-md bg-dark-surface-container border p-gutter-md flex flex-col gap-gutter-sm transition-colors duration-state-change ${
                          isFeatured
                            ? 'border-dark-primary'
                            : `border-dark-outline-variant ${col.hoverBorderClass}`
                        }`}
                      >
                        <div className="flex items-center justify-between gap-gutter-sm">
                          <span
                            className={`font-mono text-mono-md text-dark-on-surface px-gutter-sm py-gutter-xs rounded-sm bg-dark-surface-container-highest border tabular-nums ${
                              isFeatured ? 'border-dark-primary' : 'border-dark-outline-variant'
                            }`}
                          >
                            {order.plate}
                          </span>
                          <span className={`font-label text-label-sm ${col.badgeTextClass}`}>
                            {order.bayLabel}
                          </span>
                        </div>

                        <Link
                          to={`/orden/${order.id}`}
                          className="flex flex-col gap-gutter-xs group"
                        >
                          <span className="font-title text-title-lg text-dark-on-surface group-hover:text-accent transition-colors">
                            {order.vehicleTitle}
                          </span>
                          <span className="font-body text-body-md text-dark-on-surface-variant">
                            {order.summary}
                          </span>
                        </Link>

                        <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
                          <div className="flex items-center gap-gutter-sm min-w-0">
                            <span className="w-7 h-7 rounded-full bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center font-label text-[11px] text-dark-on-surface shrink-0">
                              {order.technicianInitials}
                            </span>
                            <span className="font-label text-label-sm text-dark-on-surface-variant truncate">
                              {order.technicianName}
                            </span>
                          </div>
                          <span className="font-mono text-[12px] text-dark-outline tabular-nums shrink-0">
                            #{order.orderNumber}
                          </span>
                        </div>

                        <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-label text-label-sm text-dark-on-surface-variant">
                              Progreso
                            </span>
                            <span
                              className={`font-label text-label-sm tabular-nums ${
                                order.stage === 'entrega'
                                  ? 'text-success'
                                  : isFeatured
                                  ? 'text-accent'
                                  : 'text-dark-on-surface'
                              }`}
                            >
                              {order.completedTasks}/{order.totalTasks}
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-dark-surface-container-highest overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-surface-enter ${
                                order.completedTasks === 0 ? 'bg-dark-outline' : col.barClass
                              }`}
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                        </div>

                        {/* Direct links to connected modules + stage advance */}
                        <div className="pt-gutter-sm border-t border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-xs">
                          <div className="flex items-center gap-1.5">
                            <Link
                              to={`/inspeccion/${order.id}`}
                              title="Inspección visual y daños"
                              className="inline-flex items-center justify-center w-8 h-8 rounded bg-dark-surface-container-low border border-dark-outline-variant hover:border-dark-primary text-dark-on-surface-variant hover:text-accent transition-colors"
                            >
                              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                                car_crash
                              </span>
                            </Link>
                            <Link
                              to={`/orden/${order.id}`}
                              title="Orden de trabajo activa"
                              className="inline-flex items-center justify-center w-8 h-8 rounded bg-dark-surface-container-low border border-dark-outline-variant hover:border-dark-primary text-dark-on-surface-variant hover:text-accent transition-colors"
                            >
                              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                                engineering
                              </span>
                            </Link>
                            <Link
                              to={`/presupuesto/${order.id}`}
                              title="Presupuesto y firma digital"
                              className="inline-flex items-center justify-center w-8 h-8 rounded bg-dark-surface-container-low border border-dark-outline-variant hover:border-dark-primary text-dark-on-surface-variant hover:text-accent transition-colors"
                            >
                              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                                draw
                              </span>
                            </Link>
                            <Link
                              to={`/entrega/${order.id}`}
                              title="Entrega final y cobro"
                              className="inline-flex items-center justify-center w-8 h-8 rounded bg-dark-surface-container-low border border-dark-outline-variant hover:border-success text-dark-on-surface-variant hover:text-success transition-colors"
                            >
                              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                                payments
                              </span>
                            </Link>
                          </div>
                          {order.stage === 'entrega' ? (
                            <Link
                              to={`/entrega/${order.id}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-dark-primary text-dark-on-primary font-label text-[12px] hover:bg-accent/90 transition-colors duration-state-change"
                            >
                              <span>Cobrar y Entregar</span>
                              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                                arrow_forward
                              </span>
                            </Link>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleAdvanceOrder(order.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-dark-surface-container-high border border-dark-outline-variant hover:border-dark-primary text-dark-on-surface font-label text-[12px] transition-colors duration-state-change"
                            >
                              <span>{col.nextActionLabel}</span>
                              <span className="material-symbols-outlined text-[15px] text-accent" aria-hidden="true">
                                arrow_forward
                              </span>
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}
