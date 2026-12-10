import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { DualPrice } from '../components/DualPrice';
import { OrderWorkflowBar } from '../components/OrderWorkflowBar';
import {
  addPartToOrder,
  assignOrderMechanic,
  getInventory,
  getMechanics,
  getWorkOrderById,
  removePartFromOrder,
  setOrderStage,
  updateOrderTasks,
} from '../services/storage';
import type {
  InventoryPart,
  MechanicProfile,
  OrderStage,
  OrderTask,
  WorkOrder,
} from '../types/workshop';

const STAGE_ORDER: OrderStage[] = ['recepcion', 'diagnostico', 'reparacion', 'entrega'];

const STAGE_LABELS: Record<OrderStage, { label: string; dotClass: string }> = {
  recepcion: { label: 'En recepción', dotClass: 'bg-dark-outline' },
  diagnostico: { label: 'En diagnóstico', dotClass: 'bg-warning' },
  reparacion: { label: 'En reparación', dotClass: 'bg-accent' },
  entrega: { label: 'Listo para entrega', dotClass: 'bg-success' },
};

function formatMinutesToHours(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')} h`;
}

export function WorkOrderPage() {
  const { ordenId = '' } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState<WorkOrder | undefined>(() => getWorkOrderById(ordenId));
  const [inventory, setInventory] = useState<InventoryPart[]>(() => getInventory());
  const [mechanics] = useState<MechanicProfile[]>(() => getMechanics());

  // Inline add task state
  const [showAddTask, setShowAddTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskMinutes, setNewTaskMinutes] = useState('30');
  const [newTaskCost, setNewTaskCost] = useState('25');

  // Inline inventory picker state
  const [showPartPicker, setShowPartPicker] = useState(false);
  const [partSearch, setPartSearch] = useState('');

  const filteredInventory = useMemo(() => {
    const q = partSearch.trim().toLowerCase();
    return inventory.filter(
      (item) =>
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [inventory, partSearch]);

  if (!order) {
    return (
      <main className="flex-1 w-full max-w-3xl mx-auto px-page-margin py-gutter-xl">
        <div className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
          <span className="material-symbols-outlined text-[40px] text-dark-error" aria-hidden="true">
            error
          </span>
          <h1 className="font-headline text-headline-md text-dark-on-surface">
            Orden no encontrada
          </h1>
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

  const completedCount = order.tasks.filter((t) => t.completed).length;
  const totalTasks = order.tasks.length;
  const progressPct = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;

  const totalEstimatedMinutes = order.tasks.reduce((sum, t) => sum + t.durationMinutes, 0);
  const completedMinutes = order.tasks
    .filter((t) => t.completed)
    .reduce((sum, t) => sum + t.durationMinutes, 0);

  const laborSubtotal = order.tasks.reduce((sum, t) => sum + t.laborCost, 0);
  const partsSubtotal = order.parts.reduce((sum, p) => sum + p.unitPrice * p.quantity, 0);
  const combinedSubtotal = laborSubtotal + partsSubtotal;

  const stageMeta = STAGE_LABELS[order.stage];

  const handleCycleStage = () => {
    const nextIdx = (STAGE_ORDER.indexOf(order.stage) + 1) % STAGE_ORDER.length;
    const updated = setOrderStage(order.id, STAGE_ORDER[nextIdx]);
    if (updated) setOrder(updated);
  };

  const handleMechanicChange = (mechanicName: string) => {
    const updated = assignOrderMechanic(order.id, mechanicName);
    if (updated) setOrder(updated);
  };

  const handleToggleTask = (taskId: string) => {
    const nextTasks: OrderTask[] = order.tasks.map((task) =>
      task.id === taskId ? { ...task, completed: !task.completed } : task
    );
    const updated = updateOrderTasks(order.id, nextTasks);
    if (updated) setOrder(updated);
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const task: OrderTask = {
      id: `t-${Date.now()}`,
      title: newTaskTitle.trim(),
      durationMinutes: Math.max(5, Number(newTaskMinutes) || 30),
      laborCost: Math.max(0, Number(newTaskCost) || 0),
      completed: false,
    };
    const updated = updateOrderTasks(order.id, [...order.tasks, task]);
    if (updated) setOrder(updated);

    setNewTaskTitle('');
    setNewTaskMinutes('30');
    setNewTaskCost('25');
    setShowAddTask(false);
  };

  const handleDeleteTask = (taskId: string) => {
    const nextTasks = order.tasks.filter((t) => t.id !== taskId);
    const updated = updateOrderTasks(order.id, nextTasks);
    if (updated) setOrder(updated);
  };

  const handleAddPart = (partId: string) => {
    const res = addPartToOrder(order.id, partId, 1);
    if (res.order) setOrder(res.order);
    setInventory(res.inventory);
  };

  const handleRemovePart = (partId: string) => {
    const res = removePartFromOrder(order.id, partId);
    if (res.order) setOrder(res.order);
    setInventory(res.inventory);
  };

  const handleFinishToDelivery = () => {
    const allCompleted = order.tasks.map((t) => ({ ...t, completed: true }));
    updateOrderTasks(order.id, allCompleted);
    const updated = setOrderStage(order.id, 'entrega');
    if (updated) setOrder(updated);
    navigate(`/entrega/${order.id}`);
  };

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
                Orden #{order.orderNumber}
              </h1>
              <span className="font-label text-label-sm text-dark-on-surface-variant mt-1 truncate">
                {order.bayLabel} · {stageMeta.label}
              </span>
            </div>
          </div>

          <span className="font-mono text-mono-md px-gutter-sm py-gutter-xs rounded-sm bg-dark-surface-container-highest text-accent border border-dark-outline-variant tabular-nums shrink-0">
            {progressPct}% avance
          </span>
        </div>
      </header>

      <OrderWorkflowBar
        orderId={order.id}
        damagesCount={order.damages.length}
        progressPct={progressPct}
        authorized={Boolean(order.authorizedAt)}
      />

      {/* Main Workspace */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-xl">
        {/* BLOQUE 1: Cabecera de estado */}
        <section aria-labelledby="status-header-heading" className="flex flex-col gap-gutter-md">
          <h2 id="status-header-heading" className="sr-only">
            Cabecera de estado de la orden
          </h2>
          <article className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-lg">
            {/* Top Row: Plate + Vehicle + Interactive Status Badge */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md pb-gutter-md border-b border-dark-outline-variant">
              <div className="flex flex-wrap items-center gap-gutter-md">
                <span className="font-mono text-mono-lg tabular-nums px-gutter-md py-gutter-xs rounded-sm bg-dark-surface-container-highest text-dark-on-surface border border-dark-primary shrink-0">
                  {order.plate}
                </span>
                <div className="flex flex-col">
                  <span className="font-headline text-headline-md text-dark-on-surface">
                    {order.vehicleTitle}
                  </span>
                  <span className="font-body text-body-md text-dark-on-surface-variant">
                    Propietario: {order.ownerName}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCycleStage}
                aria-label="Cambiar estado de la orden"
                className="self-start sm:self-center inline-flex items-center gap-gutter-sm min-h-11 px-gutter-md py-gutter-xs rounded-full bg-dark-surface-container-high border border-dark-primary text-dark-on-surface hover:bg-dark-surface-container-highest transition-colors duration-state-change shrink-0"
              >
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${stageMeta.dotClass}`} />
                <span className="font-label text-label-md">{stageMeta.label}</span>
                <span
                  className="material-symbols-outlined text-dark-on-surface-variant text-[18px]"
                  aria-hidden="true"
                >
                  swap_horiz
                </span>
              </button>
            </div>

            {/* Bottom Row: Assigned Mechanic + Timer / Progress */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md items-stretch">
              <div className="flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
                <span className="w-12 h-12 rounded-full bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center font-title text-label-lg text-accent shrink-0">
                  {order.technicianInitials}
                </span>
                <div className="flex-1 flex flex-col gap-gutter-xs min-w-0">
                  <label
                    htmlFor="mechanic-select"
                    className="font-label text-label-sm text-dark-on-surface-variant"
                  >
                    Mecánico asignado
                  </label>
                  <select
                    id="mechanic-select"
                    value={order.technicianName}
                    onChange={(e) => handleMechanicChange(e.target.value)}
                    className="w-full bg-transparent border-none font-label text-label-md text-dark-on-surface focus:outline-none p-0 cursor-pointer"
                  >
                    {!mechanics.some((m) => m.name === order.technicianName) && (
                      <option
                        value={order.technicianName}
                        className="bg-dark-surface-container text-dark-on-surface"
                      >
                        {order.technicianName}
                      </option>
                    )}
                    {mechanics.map((mech) => (
                      <option
                        key={mech.id}
                        value={mech.name}
                        className="bg-dark-surface-container text-dark-on-surface"
                      >
                        {mech.name} · {mech.specialty}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-xs">
                    <span className="material-symbols-outlined text-accent text-[20px]" aria-hidden="true">
                      timer
                    </span>
                    <span className="font-label text-label-sm text-dark-on-surface-variant">
                      Avance / Est. total
                    </span>
                  </div>
                  <span className="font-mono text-mono-md text-accent tabular-nums">
                    {progressPct}%
                  </span>
                </div>
                <span className="font-mono text-mono-lg text-dark-on-surface tabular-nums">
                  {formatMinutesToHours(completedMinutes)} / {formatMinutesToHours(totalEstimatedMinutes)}
                </span>
                <div className="w-full h-2 rounded-full bg-dark-surface-container-highest overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-surface-enter ${
                      progressPct === 100 ? 'bg-success' : 'bg-dark-primary'
                    }`}
                    style={{ width: `${Math.max(4, progressPct)}%` }}
                  />
                </div>
              </div>
            </div>
          </article>
        </section>

        {/* BLOQUE 2: Lista de tareas y mano de obra */}
        <section aria-labelledby="tasks-heading" className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-baseline gap-gutter-sm">
              <h2 id="tasks-heading" className="font-headline text-headline-md text-dark-on-surface">
                Tareas y mano de obra
              </h2>
              <span className="font-label text-label-sm text-accent tabular-nums shrink-0">
                {completedCount} de {totalTasks} listas ({progressPct}%)
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowAddTask((v) => !v)}
              className="inline-flex items-center justify-center gap-gutter-xs min-h-12 px-gutter-md py-gutter-sm rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-label hover:border-dark-primary hover:bg-dark-surface-container-highest transition-colors duration-state-change shrink-0"
            >
              <span className="material-symbols-outlined text-accent" aria-hidden="true">
                {showAddTask ? 'close' : 'add'}
              </span>
              <span className="font-label text-label-md">
                {showAddTask ? 'Cancelar' : 'Agregar tarea'}
              </span>
            </button>
          </div>

          {showAddTask && (
            <form
              onSubmit={handleAddTask}
              className="rounded-md bg-dark-surface-container border border-dark-primary p-gutter-md flex flex-col gap-gutter-sm"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-gutter-sm">
                <input
                  type="text"
                  required
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Descripción de la tarea (ej. Purga de líquido de frenos)"
                  className="sm:col-span-6 min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-body text-body-md text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-dark-primary"
                />
                <input
                  type="number"
                  min={5}
                  value={newTaskMinutes}
                  onChange={(e) => setNewTaskMinutes(e.target.value)}
                  placeholder="Min"
                  aria-label="Duración en minutos"
                  className="sm:col-span-2 min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-sm font-mono text-mono-md text-dark-on-surface tabular-nums focus:outline-none focus:border-dark-primary"
                />
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={newTaskCost}
                  onChange={(e) => setNewTaskCost(e.target.value)}
                  placeholder="USD $"
                  aria-label="Costo de mano de obra en USD"
                  className="sm:col-span-2 min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-sm font-mono text-mono-md text-dark-on-surface tabular-nums focus:outline-none focus:border-dark-primary"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 min-h-12 rounded bg-dark-primary text-dark-on-primary font-label text-label-md hover:bg-accent/90 transition-colors"
                >
                  Guardar
                </button>
              </div>
            </form>
          )}

          <ul className="flex flex-col gap-gutter-sm">
            {order.tasks.map((task) => (
              <li
                key={task.id}
                className="rounded-md bg-dark-surface-container border border-dark-outline-variant px-gutter-md py-gutter-md flex items-center justify-between gap-gutter-md"
              >
                <label className="flex items-center gap-gutter-md cursor-pointer flex-1 min-w-0">
                  <input
                    type="checkbox"
                    checked={task.completed}
                    onChange={() => handleToggleTask(task.id)}
                    className="w-7 h-7 rounded-sm accent-dark-primary bg-dark-surface-container-low border-2 border-dark-outline shrink-0 cursor-pointer"
                  />
                  <div className="flex flex-col min-w-0">
                    <span
                      className={`font-body text-body-lg ${
                        task.completed
                          ? 'text-dark-on-surface-variant line-through'
                          : 'text-dark-on-surface'
                      }`}
                    >
                      {task.title}
                    </span>
                    <span className="font-mono text-[13px] text-dark-on-surface-variant tabular-nums">
                      Mano de obra:{' '}
                      <DualPrice
                        amountUsd={task.laborCost}
                        layout="inline"
                        showUsdSuffix
                        usdClassName="font-mono text-[13px] text-dark-on-surface-variant tabular-nums"
                        vesClassName="font-mono text-[12px] text-dark-outline tabular-nums"
                      />
                    </span>
                  </div>
                </label>

                <div className="flex items-center gap-gutter-sm shrink-0">
                  <span className="font-mono text-mono-md text-dark-on-surface-variant tabular-nums">
                    {task.durationMinutes} min
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteTask(task.id)}
                    aria-label={`Eliminar tarea ${task.title}`}
                    className="inline-flex items-center justify-center w-10 h-10 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-error hover:border-dark-error transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      delete
                    </span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* BLOQUE 3: Repuestos y materiales */}
        <section aria-labelledby="parts-heading" className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-baseline gap-gutter-sm">
              <h2 id="parts-heading" className="font-headline text-headline-md text-dark-on-surface">
                Repuestos y materiales
              </h2>
              <span className="font-label text-label-sm text-dark-on-surface-variant tabular-nums shrink-0">
                {order.parts.length} asignados
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowPartPicker((v) => !v)}
              className="inline-flex items-center justify-center gap-gutter-xs min-h-12 px-gutter-md py-gutter-sm rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-label hover:border-dark-primary hover:bg-dark-surface-container-highest transition-colors duration-state-change shrink-0"
            >
              <span className="material-symbols-outlined text-accent" aria-hidden="true">
                {showPartPicker ? 'close' : 'add'}
              </span>
              <span className="font-label text-label-md">
                {showPartPicker ? 'Cerrar inventario' : 'Añadir repuesto'}
              </span>
            </button>
          </div>

          {/* Inventory Picker Drawer */}
          {showPartPicker && (
            <div className="rounded-lg bg-dark-surface-container border border-dark-primary p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm min-h-12 px-gutter-md rounded-md bg-dark-surface-container-low border border-dark-outline-variant focus-within:border-dark-primary">
                <span className="material-symbols-outlined text-accent shrink-0" aria-hidden="true">
                  inventory_2
                </span>
                <input
                  type="search"
                  value={partSearch}
                  onChange={(e) => setPartSearch(e.target.value)}
                  placeholder="Buscar repuesto por SKU, nombre o categoría..."
                  className="w-full bg-transparent border-none font-body text-body-md text-dark-on-surface placeholder:text-dark-outline focus:outline-none p-0"
                />
              </div>

              <div className="max-h-64 overflow-y-auto divide-y divide-dark-outline-variant rounded-md border border-dark-outline-variant bg-dark-surface-container-low">
                {filteredInventory.map((inv) => (
                  <div
                    key={inv.id}
                    className="px-gutter-md py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                  >
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-gutter-sm flex-wrap">
                        <span className="font-mono text-[13px] text-accent tabular-nums">
                          {inv.sku}
                        </span>
                        <span className="font-label text-label-md text-dark-on-surface">
                          {inv.name}
                        </span>
                      </div>
                      <span className="font-mono text-[13px] text-dark-on-surface-variant tabular-nums">
                        <DualPrice
                          amountUsd={inv.unitPrice}
                          layout="inline"
                          showUsdSuffix
                          usdClassName="font-mono text-[13px] text-dark-on-surface-variant tabular-nums"
                          vesClassName="font-mono text-[12px] text-dark-outline tabular-nums"
                        />{' '}
                        / {inv.unitLabel} · Stock: {inv.stock}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={inv.stock <= 0}
                      onClick={() => handleAddPart(inv.id)}
                      className="self-start sm:self-center inline-flex items-center gap-1 min-h-10 px-gutter-md rounded bg-dark-primary text-dark-on-primary font-label text-label-sm hover:bg-accent/90 disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        add
                      </span>
                      <span>Agregar</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {order.parts.length === 0 ? (
            <div className="rounded-md bg-dark-surface-container border border-dashed border-dark-outline-variant p-gutter-lg text-center font-body text-body-md text-dark-on-surface-variant">
              Aún no hay repuestos asignados. Usa &ldquo;Añadir repuesto&rdquo; para agregar desde
              el inventario.
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-sm">
              {order.parts.map((part) => {
                const invItem = inventory.find((i) => i.id === part.partId);
                const stockCount = invItem?.stock ?? 0;
                return (
                  <article
                    key={part.partId}
                    className="rounded-md bg-dark-surface-container border border-dark-outline-variant p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                  >
                    <div className="flex flex-col gap-gutter-xs">
                      <div className="flex flex-wrap items-center gap-gutter-sm">
                        <span className="font-mono text-mono-md text-accent tabular-nums">
                          {part.sku}
                        </span>
                        <span className="font-title text-title-lg text-dark-on-surface">
                          {part.name}
                        </span>
                      </div>
                      <span className="font-body text-body-md text-dark-on-surface-variant tabular-nums">
                        Cantidad: {part.quantity} {part.unitLabel} ·{' '}
                        <DualPrice
                          amountUsd={part.unitPrice * part.quantity}
                          layout="inline"
                          showUsdSuffix
                          usdClassName="font-mono text-body-md text-dark-on-surface tabular-nums"
                          vesClassName="font-mono text-[12px] text-dark-on-surface-variant tabular-nums"
                        />
                      </span>
                    </div>

                    <div className="flex items-center gap-gutter-sm self-start sm:self-center shrink-0">
                      <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-dark-surface-container-high border border-dark-outline-variant">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            stockCount > 2 ? 'bg-success' : 'bg-warning'
                          }`}
                          aria-hidden="true"
                        />
                        <span
                          className={`font-label text-label-sm tabular-nums ${
                            stockCount > 2 ? 'text-success' : 'text-warning'
                          }`}
                        >
                          Stock ({stockCount})
                        </span>
                      </span>

                      <button
                        type="button"
                        onClick={() => handleRemovePart(part.partId)}
                        aria-label={`Quitar ${part.name}`}
                        className="inline-flex items-center justify-center w-10 h-10 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-error hover:border-dark-error transition-colors"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          delete
                        </span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Bottom Action Bar */}
      <footer className="mt-auto bg-dark-surface-container-low border-t border-dark-outline-variant">
        <div className="max-w-3xl mx-auto px-page-margin py-gutter-md flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-baseline justify-between gap-gutter-sm">
            <span className="font-body text-body-md text-dark-on-surface-variant">
              Subtotal estimado (mano de obra + repuestos)
            </span>
            <DualPrice
              amountUsd={combinedSubtotal}
              align="right"
              showUsdSuffix
              usdClassName="font-mono text-mono-lg text-dark-on-surface tabular-nums"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <Link
              to={`/presupuesto/${order.id}`}
              className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-14 px-gutter-lg py-gutter-md rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-label hover:border-dark-primary hover:bg-dark-surface-container-highest active:scale-[0.99] transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-accent" aria-hidden="true">
                draw
              </span>
              <span className="font-label text-label-lg">Presupuesto y firma</span>
            </Link>

            <button
              type="button"
              onClick={handleFinishToDelivery}
              className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-14 px-gutter-lg py-gutter-md rounded bg-dark-primary text-dark-on-primary font-label hover:bg-accent/90 active:scale-[0.99] transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                check_circle
              </span>
              <span className="font-label text-label-lg">Finalizar y pasar a entrega</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
