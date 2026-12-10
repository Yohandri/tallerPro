import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DualPrice } from '../components/DualPrice';
import {
  formatDualText,
  formatUSD,
  hasActiveVesRate,
  useCurrencySettings,
} from '../services/currency';
import { getCompletedOrders, getMechanics } from '../services/storage';
import type { CompletedOrderRecord, MechanicProfile } from '../types/workshop';

type DateRange = 'hoy' | 'semana' | 'mes' | 'todo';

const RANGE_OPTIONS: Array<{ key: DateRange; label: string }> = [
  { key: 'hoy', label: 'Hoy' },
  { key: 'semana', label: 'Esta semana' },
  { key: 'mes', label: 'Este mes' },
  { key: 'todo', label: 'Todo' },
];

const WEEK_DAYS = [
  { dayIndex: 1, label: 'Lun' },
  { dayIndex: 2, label: 'Mar' },
  { dayIndex: 3, label: 'Mié' },
  { dayIndex: 4, label: 'Jue' },
  { dayIndex: 5, label: 'Vie' },
  { dayIndex: 6, label: 'Sáb' },
  { dayIndex: 0, label: 'Dom' },
];

function isInRange(isoDate: string, range: DateRange): boolean {
  if (range === 'todo') return true;
  const now = new Date();
  const target = new Date(isoDate);
  const diffMs = now.getTime() - target.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);

  if (range === 'hoy') {
    return (
      target.getFullYear() === now.getFullYear() &&
      target.getMonth() === now.getMonth() &&
      target.getDate() === now.getDate()
    );
  }
  if (range === 'semana') {
    return diffDays <= 7;
  }
  return diffDays <= 31;
}

export function ReportsPage() {
  const [range, setRange] = useState<DateRange>('mes');
  const [completedOrders] = useState<CompletedOrderRecord[]>(() => getCompletedOrders());
  const [mechanics] = useState<MechanicProfile[]>(() => getMechanics());
  const currency = useCurrencySettings();
  const showVes = hasActiveVesRate(currency) && currency.exchangeRate !== null;

  const filtered = useMemo(
    () => completedOrders.filter((o) => isInRange(o.completedAt, range)),
    [completedOrders, range]
  );

  const metrics = useMemo(() => {
    const totalRevenue = filtered.reduce((sum, o) => sum + o.grandTotal, 0);
    const totalLabor = filtered.reduce((sum, o) => sum + o.laborTotal, 0);
    const totalParts = filtered.reduce((sum, o) => sum + o.partsTotal, 0);
    const baseSubtotal = totalLabor + totalParts;

    // Estimated net profit: ~72% margin on labor, ~32% margin on parts
    const netProfit = totalLabor * 0.72 + totalParts * 0.32;
    const laborShare = baseSubtotal > 0 ? Math.round((totalLabor / baseSubtotal) * 100) : 0;
    const partsShare = baseSubtotal > 0 ? 100 - laborShare : 0;
    const avgTicket = filtered.length > 0 ? totalRevenue / filtered.length : 0;

    return {
      totalRevenue,
      totalLabor,
      totalParts,
      netProfit,
      laborShare,
      partsShare,
      avgTicket,
      count: filtered.length,
    };
  }, [filtered]);

  // Grouped bar chart: Labor vs Parts by day of week
  const dailyComparison = useMemo(() => {
    const map = new Map<number, { labor: number; parts: number }>();
    WEEK_DAYS.forEach((d) => map.set(d.dayIndex, { labor: 0, parts: 0 }));

    filtered.forEach((order) => {
      const day = new Date(order.completedAt).getDay();
      const entry = map.get(day);
      if (entry) {
        entry.labor += order.laborTotal;
        entry.parts += order.partsTotal;
      }
    });

    const rows = WEEK_DAYS.map((d) => {
      const val = map.get(d.dayIndex) ?? { labor: 0, parts: 0 };
      return { label: d.label, labor: val.labor, parts: val.parts };
    });

    const maxVal = Math.max(1, ...rows.flatMap((r) => [r.labor, r.parts]));
    return { rows, maxVal };
  }, [filtered]);

  // Top 5 most requested services
  const topServices = useMemo(() => {
    const counts = new Map<string, number>();
    filtered.forEach((order) => {
      order.serviceNames.forEach((name) => {
        counts.set(name, (counts.get(name) ?? 0) + 1);
      });
    });

    const sorted = Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const maxCount = Math.max(1, sorted[0]?.count ?? 1);
    return { items: sorted, maxCount };
  }, [filtered]);

  // Mechanic productivity table (active mechanics + any historical technicians in completed orders)
  const mechanicStats = useMemo(() => {
    const byName = new Map<string, MechanicProfile>();
    mechanics.forEach((m) => byName.set(m.name, m));
    filtered.forEach((o) => {
      if (o.technicianName && !byName.has(o.technicianName)) {
        const initials = o.technicianName
          .split(/\s+/)
          .filter(Boolean)
          .map((p) => p[0])
          .join('')
          .toUpperCase()
          .slice(0, 2);
        byName.set(o.technicianName, {
          id: `hist-${o.technicianName}`,
          name: o.technicianName,
          initials: initials || '--',
          specialty: 'Técnico registrado',
        });
      }
    });

    const stats = Array.from(byName.values()).map((mech) => {
      const mechOrders = filtered.filter((o) => o.technicianName === mech.name);
      const billedHours = mechOrders.reduce((sum, o) => sum + o.billedHours, 0);
      const revenue = mechOrders.reduce((sum, o) => sum + o.grandTotal, 0);
      const efficiency =
        mechOrders.length > 0
          ? Math.min(99, Math.round(86 + mechOrders.length * 2.2))
          : 0;

      return {
        ...mech,
        carsServiced: mechOrders.length,
        billedHours: Number(billedHours.toFixed(1)),
        efficiency,
        revenue,
      };
    });

    return stats.sort((a, b) => b.revenue - a.revenue);
  }, [filtered, mechanics]);

  const handleExportCsv = () => {
    const headers = [
      'Orden',
      'Fecha',
      'Placa',
      'Vehiculo',
      'Cliente',
      'Mecanico',
      'ManoDeObra_USD',
      'Repuestos_USD',
      'IVA_USD',
      'Total_USD',
      ...(showVes ? ['Total_Bs'] : []),
      'MetodoPago',
    ];
    const rows = filtered.map((o) => [
      o.orderNumber,
      new Date(o.completedAt).toLocaleDateString('es-VE'),
      o.plate,
      `"${o.vehicleTitle}"`,
      `"${o.ownerName}"`,
      `"${o.technicianName}"`,
      o.laborTotal.toFixed(2),
      o.partsTotal.toFixed(2),
      o.ivaAmount.toFixed(2),
      o.grandTotal.toFixed(2),
      ...(showVes && currency.exchangeRate
        ? [(o.grandTotal * currency.exchangeRate).toFixed(2)]
        : []),
      `"${o.paymentMethod}"`,
    ]);

    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tallerpro-reporte-${range}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-full flex flex-col bg-dark-surface">
      {/* Top App Bar */}
      <header className="sticky top-0 z-10 bg-dark-surface-container-low border-b border-dark-outline-variant">
        <div className="max-w-7xl mx-auto px-page-margin py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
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
                Reportes y Rendimiento
              </h1>
              <span className="font-label text-label-sm text-dark-on-surface-variant mt-1">
                Rentabilidad y productividad gerencial en tiempo real
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-md">
            {/* Date Range Selector */}
            <div className="flex flex-wrap items-center gap-gutter-xs" role="tablist">
              {RANGE_OPTIONS.map((opt) => {
                const selected = range === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setRange(opt.key)}
                    className={`min-h-10 px-gutter-md rounded-full font-label text-label-sm transition-colors duration-state-change ${
                      selected
                        ? 'bg-dark-primary text-dark-on-primary'
                        : 'bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center justify-center gap-gutter-xs min-h-12 px-gutter-md py-gutter-sm rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-label hover:border-dark-primary hover:bg-dark-surface-container-highest transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-accent" aria-hidden="true">
                ios_share
              </span>
              <span className="font-label text-label-md">Exportar CSV</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Reports Workspace */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
        {/* 4 Financial KPIs */}
        <section
          aria-label="Indicadores financieros clave"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md"
        >
          <article className="rounded-md bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-sm text-dark-on-surface-variant">
                Ingresos Totales
              </span>
              <span className="font-label text-label-sm text-success tabular-nums">IVA incl.</span>
            </div>
            <DualPrice
              amountUsd={metrics.totalRevenue}
              showUsdSuffix
              usdClassName="font-headline text-headline-lg text-dark-on-surface tabular-nums"
              vesClassName="font-mono text-[13px] text-dark-on-surface-variant tabular-nums"
            />
            <span className="font-body text-body-md text-dark-on-surface-variant">
              Facturación acumulada del período
            </span>
          </article>

          <article className="rounded-md bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-sm text-dark-on-surface-variant">
                Ganancia Neta Est.
              </span>
              <span className="font-label text-label-sm text-success tabular-nums">
                {metrics.totalRevenue > 0
                  ? `${Math.round((metrics.netProfit / metrics.totalRevenue) * 100)}% margen`
                  : '0%'}
              </span>
            </div>
            <DualPrice
              amountUsd={metrics.netProfit}
              showUsdSuffix
              usdClassName="font-headline text-headline-lg text-accent tabular-nums"
              vesClassName="font-mono text-[13px] text-dark-on-surface-variant tabular-nums"
            />
            <span className="font-body text-body-md text-dark-on-surface-variant tabular-nums">
              Mano de obra {metrics.laborShare}% · Repuestos {metrics.partsShare}%
            </span>
          </article>

          <article className="rounded-md bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-sm text-dark-on-surface-variant">
                Ticket Promedio
              </span>
              <span className="font-label text-label-sm text-dark-on-surface-variant">
                Por orden
              </span>
            </div>
            <DualPrice
              amountUsd={metrics.avgTicket}
              showUsdSuffix
              usdClassName="font-headline text-headline-lg text-dark-on-surface tabular-nums"
              vesClassName="font-mono text-[13px] text-dark-on-surface-variant tabular-nums"
            />
            <span className="font-body text-body-md text-dark-on-surface-variant">
              Promedio por vehículo entregado
            </span>
          </article>

          <article className="rounded-md bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-sm text-dark-on-surface-variant">
                Órdenes Completadas
              </span>
              <span className="font-label text-label-sm text-success">Cobradas</span>
            </div>
            <span className="font-headline text-headline-lg text-dark-on-surface tabular-nums">
              {metrics.count} {metrics.count === 1 ? 'orden' : 'órdenes'}
            </span>
            <span className="font-body text-body-md text-dark-on-surface-variant">
              Incluye entregas cerradas hoy
            </span>
          </article>
        </section>

        {/* 2-Column Performance Charts */}
        <section
          aria-label="Gráficos de rendimiento"
          className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md"
        >
          {/* Left Chart: Labor vs Parts Bar Chart */}
          <article className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-title text-title-lg text-dark-on-surface">
                  Mano de Obra vs. Repuestos
                </h2>
                <span className="font-body text-body-md text-dark-on-surface-variant tabular-nums">
                  Mano de obra: {formatUSD(metrics.totalLabor)} USD · Repuestos:{' '}
                  {formatUSD(metrics.totalParts)} USD
                </span>
              </div>
              <div className="flex items-center gap-gutter-md shrink-0">
                <div className="flex items-center gap-gutter-xs">
                  <span className="w-3 h-3 rounded-sm bg-dark-primary" aria-hidden="true" />
                  <span className="font-label text-label-sm text-dark-on-surface">
                    Mano de obra
                  </span>
                </div>
                <div className="flex items-center gap-gutter-xs">
                  <span
                    className="w-3 h-3 rounded-sm bg-dark-on-surface-variant"
                    aria-hidden="true"
                  />
                  <span className="font-label text-label-sm text-dark-on-surface-variant">
                    Repuestos
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-gutter-xs sm:gap-gutter-sm items-end h-52 pt-gutter-md border-b border-dark-outline-variant pb-gutter-sm">
              {dailyComparison.rows.map((day) => {
                const laborPct =
                  day.labor > 0 ? Math.max(8, Math.round((day.labor / dailyComparison.maxVal) * 100)) : 2;
                const partsPct =
                  day.parts > 0 ? Math.max(8, Math.round((day.parts / dailyComparison.maxVal) * 100)) : 2;

                return (
                  <div
                    key={day.label}
                    className="flex flex-col items-center gap-gutter-xs h-full justify-end"
                  >
                    <div className="w-full flex items-end justify-center gap-1 h-40">
                      <div
                        className="w-3 sm:w-5 rounded-t bg-dark-primary transition-all duration-surface-enter"
                        style={{ height: `${laborPct}%` }}
                        title={`${day.label} · Mano de obra: ${formatDualText(day.labor, currency)}`}
                      />
                      <div
                        className="w-3 sm:w-5 rounded-t bg-dark-on-surface-variant transition-all duration-surface-enter"
                        style={{ height: `${partsPct}%` }}
                        title={`${day.label} · Repuestos: ${formatDualText(day.parts, currency)}`}
                      />
                    </div>
                    <span className="font-label text-label-sm text-dark-on-surface-variant">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </article>

          {/* Right Chart: Top 5 Most Requested Services */}
          <article className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-title text-title-lg text-dark-on-surface">
                Top 5 Servicios Más Solicitados
              </h2>
              <span className="font-body text-body-md text-dark-on-surface-variant">
                Volumen de órdenes completadas por tipo de servicio
              </span>
            </div>

            {topServices.items.length === 0 ? (
              <div className="flex-1 flex items-center justify-center font-body text-body-md text-dark-outline">
                Sin servicios completados en este rango de fechas.
              </div>
            ) : (
              <div className="flex flex-col gap-gutter-md">
                {topServices.items.map((srv, idx) => {
                  const pct = Math.max(12, Math.round((srv.count / topServices.maxCount) * 100));
                  return (
                    <div key={srv.name} className="flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <span className="font-label text-label-md text-dark-on-surface truncate">
                          {srv.name}
                        </span>
                        <span
                          className={`font-mono text-mono-md tabular-nums shrink-0 ${
                            idx === 0 ? 'text-accent' : 'text-dark-on-surface'
                          }`}
                        >
                          {srv.count}
                        </span>
                      </div>
                      <div className="w-full h-3 rounded-full bg-dark-surface-container-highest overflow-hidden">
                        <div
                          className="h-full bg-dark-primary rounded-full transition-all duration-surface-enter"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </article>
        </section>

        {/* Mechanic Productivity Table */}
        <section
          aria-labelledby="productivity-heading"
          className="rounded-lg bg-dark-surface-container border border-dark-outline-variant overflow-hidden"
        >
          <div className="px-gutter-lg py-gutter-md bg-dark-surface-container-high border-b border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 id="productivity-heading" className="font-title text-title-lg text-dark-on-surface">
              Productividad por mecánico
            </h2>
            <span className="font-label text-label-sm text-dark-on-surface-variant shrink-0">
              {mechanicStats.length} técnicos activos
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-dark-outline-variant bg-dark-surface-container-low">
                  <th
                    scope="col"
                    className="px-gutter-lg py-gutter-md font-label text-label-sm text-dark-on-surface-variant"
                  >
                    Mecánico
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-md py-gutter-md font-label text-label-sm text-dark-on-surface-variant"
                  >
                    Autos atendidos
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-md py-gutter-md font-label text-label-sm text-dark-on-surface-variant"
                  >
                    Horas facturadas
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-md py-gutter-md font-label text-label-sm text-dark-on-surface-variant"
                  >
                    Eficiencia
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-lg py-gutter-md font-label text-label-sm text-dark-on-surface-variant text-right"
                  >
                    Monto generado
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-outline-variant">
                {mechanicStats.map((mech) => (
                  <tr
                    key={mech.id}
                    className="hover:bg-dark-surface-container-high transition-colors duration-state-change"
                  >
                    <td className="px-gutter-lg py-gutter-md">
                      <div className="flex items-center gap-gutter-sm">
                        <span className="w-10 h-10 rounded-full bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center font-title text-label-md text-accent shrink-0">
                          {mech.initials}
                        </span>
                        <div className="flex flex-col">
                          <span className="font-label text-label-md text-dark-on-surface">
                            {mech.name}
                          </span>
                          <span className="font-label text-label-sm text-dark-on-surface-variant">
                            {mech.specialty}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-gutter-md py-gutter-md font-mono text-mono-md text-dark-on-surface tabular-nums">
                      {mech.carsServiced}
                    </td>
                    <td className="px-gutter-md py-gutter-md font-mono text-mono-md text-dark-on-surface tabular-nums">
                      {mech.billedHours} h
                    </td>
                    <td className="px-gutter-md py-gutter-md">
                      <span
                        className={`font-mono text-mono-md tabular-nums ${
                          mech.efficiency >= 92
                            ? 'text-success'
                            : mech.efficiency > 0
                            ? 'text-accent'
                            : 'text-dark-outline'
                        }`}
                      >
                        {mech.efficiency > 0 ? `${mech.efficiency}%` : '—'}
                      </span>
                    </td>
                    <td className="px-gutter-lg py-gutter-md text-right">
                      <DualPrice
                        amountUsd={mech.revenue}
                        align="right"
                        showUsdSuffix
                        usdClassName="font-mono text-mono-md text-dark-on-surface tabular-nums"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
