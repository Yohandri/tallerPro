import {
  INITIAL_COMPLETED_ORDERS,
  INITIAL_DELIVERED_TODAY,
  INITIAL_INVENTORY,
  INITIAL_SERVICES,
  INITIAL_VEHICLES,
  INITIAL_WORK_ORDERS,
  MECHANICS,
} from '../data/mockData';
import type {
  CompletedOrderRecord,
  DamageMarker,
  InventoryPart,
  MechanicProfile,
  OrderPart,
  OrderStage,
  OrderTask,
  PaymentMethod,
  ServiceHistoryEntry,
  ServiceItem,
  VehicleRecord,
  WorkOrder,
} from '../types/workshop';

import { getCurrencySettings } from './currency';

export const IS_MOCK_ENABLED =
  import.meta.env.DEV || import.meta.env.VITE_USE_MOCK_DATA === 'true';

const STORAGE_PREFIX = IS_MOCK_ENABLED ? 'tallerpro_dev_usd_' : 'tallerpro_';

const KEYS = {
  services: `${STORAGE_PREFIX}services_v1`,
  vehicles: `${STORAGE_PREFIX}vehicles_v1`,
  orders: `${STORAGE_PREFIX}orders_v1`,
  deliveredToday: `${STORAGE_PREFIX}delivered_today_v1`,
  inventory: `${STORAGE_PREFIX}inventory_v1`,
  completedOrders: `${STORAGE_PREFIX}completed_orders_v1`,
  mechanics: `${STORAGE_PREFIX}mechanics_v1`,
  vehicleMakes: 'tallerpro_vehicle_makes_v1',
  serviceCategories: 'tallerpro_service_categories_v1',
  inventoryCategories: 'tallerpro_inventory_categories_v1',
} as const;

export const DEFAULT_VEHICLE_MAKES: string[] = [
  'Toyota',
  'Nissan',
  'Ford',
  'Honda',
  'Mazda',
  'Volkswagen',
  'Chevrolet',
  'Kia',
  'Hyundai',
];

export const DEFAULT_SERVICE_CATEGORIES: string[] = [
  'Mantenimiento',
  'Mecánica General',
  'Electrónica',
  'Cauchos/Frenos',
];

export const DEFAULT_INVENTORY_CATEGORIES: string[] = [
  'Filtros',
  'Frenos',
  'Lubricantes',
  'Suspensión',
  'Eléctrico',
  'Electrónica',
];

const DEFAULT_SERVICES: ServiceItem[] = IS_MOCK_ENABLED ? INITIAL_SERVICES : [];
const DEFAULT_VEHICLES: VehicleRecord[] = IS_MOCK_ENABLED ? INITIAL_VEHICLES : [];
const DEFAULT_WORK_ORDERS: WorkOrder[] = IS_MOCK_ENABLED ? INITIAL_WORK_ORDERS : [];
const DEFAULT_INVENTORY: InventoryPart[] = IS_MOCK_ENABLED ? INITIAL_INVENTORY : [];
const DEFAULT_COMPLETED_ORDERS: CompletedOrderRecord[] = IS_MOCK_ENABLED
  ? INITIAL_COMPLETED_ORDERS
  : [];
const DEFAULT_MECHANICS: MechanicProfile[] = IS_MOCK_ENABLED ? MECHANICS : [];
const DEFAULT_DELIVERED_TODAY = IS_MOCK_ENABLED ? INITIAL_DELIVERED_TODAY : 0;

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      window.localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted modes
  }
}

function hydrateOrder(order: WorkOrder): WorkOrder {
  const seed = IS_MOCK_ENABLED ? INITIAL_WORK_ORDERS.find((s) => s.id === order.id) : undefined;
  const damages = Array.isArray(order.damages) ? order.damages : seed?.damages ?? [];
  const tasks = Array.isArray(order.tasks)
    ? order.tasks
    : seed?.tasks ?? [
        {
          id: `t-${order.id}-1`,
          title: order.summary || 'Revisión general de recepción',
          durationMinutes: 45,
          laborCost: 25,
          completed: order.completedTasks > 0,
        },
      ];
  const parts = Array.isArray(order.parts) ? order.parts : seed?.parts ?? [];
  const completedTasks = tasks.filter((t) => t.completed).length;
  const totalTasks = Math.max(1, tasks.length);

  return {
    ...order,
    damages,
    tasks,
    parts,
    completedTasks,
    totalTasks,
  };
}

// --- Services Catalog ---

export function getServices(): ServiceItem[] {
  return readStorage<ServiceItem[]>(KEYS.services, DEFAULT_SERVICES);
}

export function getActiveServices(): ServiceItem[] {
  return getServices().filter((s) => s.active);
}

export function saveServices(services: ServiceItem[]): ServiceItem[] {
  writeStorage(KEYS.services, services);
  return services;
}

export function toggleServiceActive(serviceId: string): ServiceItem[] {
  const updated = getServices().map((srv) =>
    srv.id === serviceId ? { ...srv, active: !srv.active } : srv
  );
  return saveServices(updated);
}

export function upsertService(item: Omit<ServiceItem, 'id'> & { id?: string }): ServiceItem[] {
  const current = getServices();
  if (item.id) {
    const updated = current.map((srv) =>
      srv.id === item.id ? { ...srv, ...item, id: srv.id } : srv
    );
    return saveServices(updated);
  }
  const newItem: ServiceItem = {
    ...item,
    id: `srv-${Date.now()}`,
  };
  return saveServices([newItem, ...current]);
}

// --- Inventory ---

function hydrateInventoryPart(part: InventoryPart): InventoryPart {
  const seed = IS_MOCK_ENABLED
    ? INITIAL_INVENTORY.find((p) => p.id === part.id || p.sku === part.sku)
    : undefined;
  return {
    ...part,
    brand: part.brand ?? seed?.brand ?? 'Genérico OEM',
    shelf: part.shelf ?? seed?.shelf ?? 'Estante A-01',
    minStock: typeof part.minStock === 'number' ? part.minStock : seed?.minStock ?? 4,
  };
}

export function getInventory(): InventoryPart[] {
  return readStorage<InventoryPart[]>(KEYS.inventory, DEFAULT_INVENTORY).map(hydrateInventoryPart);
}

export function saveInventory(parts: InventoryPart[]): InventoryPart[] {
  writeStorage(KEYS.inventory, parts);
  return parts;
}

export function adjustInventoryStock(partId: string, delta: number): InventoryPart[] {
  const updated = getInventory().map((part) =>
    part.id === partId ? { ...part, stock: Math.max(0, part.stock + delta) } : part
  );
  return saveInventory(updated);
}

export function upsertInventoryPart(
  item: Omit<InventoryPart, 'id'> & { id?: string }
): InventoryPart[] {
  const current = getInventory();
  if (item.id) {
    const updated = current.map((part) =>
      part.id === item.id ? { ...part, ...item, id: part.id } : part
    );
    return saveInventory(updated);
  }
  const created: InventoryPart = {
    ...item,
    id: `part-${Date.now()}`,
    sku: item.sku.trim().toUpperCase(),
  };
  return saveInventory([created, ...current]);
}

export function deleteInventoryPart(partId: string): InventoryPart[] {
  const updated = getInventory().filter((part) => part.id !== partId);
  return saveInventory(updated);
}

// --- Vehicles ---

export function getVehicles(): VehicleRecord[] {
  return readStorage<VehicleRecord[]>(KEYS.vehicles, DEFAULT_VEHICLES);
}

export function saveVehicles(vehicles: VehicleRecord[]): VehicleRecord[] {
  writeStorage(KEYS.vehicles, vehicles);
  return vehicles;
}

export function getVehicleById(vehicleId: string): VehicleRecord | undefined {
  return getVehicles().find((v) => v.id === vehicleId);
}

export function normalizePlate(raw: string): string {
  return raw.trim().toUpperCase();
}

export function searchVehicles(query: string): VehicleRecord[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const compactQ = q.replace(/[-\s]/g, '');
  return getVehicles().filter((v) => {
    const compactPlate = v.plate.toLowerCase().replace(/[-\s]/g, '');
    return (
      v.plate.toLowerCase().includes(q) ||
      compactPlate.includes(compactQ) ||
      v.ownerName.toLowerCase().includes(q) ||
      `${v.make} ${v.model}`.toLowerCase().includes(q)
    );
  });
}

export function registerVehicle(data: Omit<VehicleRecord, 'id' | 'history'>): VehicleRecord {
  const vehicles = getVehicles();
  const normalized = normalizePlate(data.plate);
  const existing = vehicles.find((v) => v.plate === normalized);
  if (existing) {
    const updatedRecord: VehicleRecord = {
      ...existing,
      ...data,
      plate: normalized,
    };
    saveVehicles(vehicles.map((v) => (v.id === existing.id ? updatedRecord : v)));
    return updatedRecord;
  }

  const created: VehicleRecord = {
    ...data,
    id: `veh-${Date.now()}`,
    plate: normalized,
    history: [],
  };
  saveVehicles([created, ...vehicles]);
  return created;
}

export function updateVehicleMileage(vehicleId: string, mileage: number): VehicleRecord[] {
  const updated = getVehicles().map((v) => (v.id === vehicleId ? { ...v, mileage } : v));
  return saveVehicles(updated);
}

// --- Vehicle Makes (Brands) ---

export function getVehicleMakes(): string[] {
  const list = readStorage<string[]>(KEYS.vehicleMakes, DEFAULT_VEHICLE_MAKES);
  return Array.isArray(list) && list.length > 0 ? list : DEFAULT_VEHICLE_MAKES;
}

export function addVehicleMake(makeName: string): string[] {
  const cleaned = makeName.trim();
  if (!cleaned) return getVehicleMakes();
  const current = getVehicleMakes();
  if (current.some((m) => m.toLowerCase() === cleaned.toLowerCase())) {
    return current;
  }
  const updated = [...current, cleaned].sort((a, b) => a.localeCompare(b, 'es'));
  writeStorage(KEYS.vehicleMakes, updated);
  return updated;
}

export function removeVehicleMake(makeName: string): string[] {
  const current = getVehicleMakes();
  if (current.length <= 1) return current;
  const updated = current.filter((m) => m !== makeName);
  writeStorage(KEYS.vehicleMakes, updated);
  return updated;
}

// --- Service Categories ---

export function getServiceCategories(): string[] {
  const list = readStorage<string[]>(KEYS.serviceCategories, DEFAULT_SERVICE_CATEGORIES);
  return Array.isArray(list) && list.length > 0 ? list : DEFAULT_SERVICE_CATEGORIES;
}

export function addServiceCategory(categoryName: string): string[] {
  const cleaned = categoryName.trim();
  if (!cleaned) return getServiceCategories();
  const current = getServiceCategories();
  if (current.some((c) => c.toLowerCase() === cleaned.toLowerCase())) {
    return current;
  }
  const updated = [...current, cleaned];
  writeStorage(KEYS.serviceCategories, updated);
  return updated;
}

export function removeServiceCategory(categoryName: string): string[] {
  const current = getServiceCategories();
  if (current.length <= 1) return current;
  const updated = current.filter((c) => c !== categoryName);
  writeStorage(KEYS.serviceCategories, updated);
  return updated;
}

// --- Inventory Categories ---

export function getInventoryCategories(): string[] {
  const list = readStorage<string[]>(KEYS.inventoryCategories, DEFAULT_INVENTORY_CATEGORIES);
  return Array.isArray(list) && list.length > 0 ? list : DEFAULT_INVENTORY_CATEGORIES;
}

export function addInventoryCategory(categoryName: string): string[] {
  const cleaned = categoryName.trim();
  if (!cleaned) return getInventoryCategories();
  const current = getInventoryCategories();
  if (current.some((c) => c.toLowerCase() === cleaned.toLowerCase())) {
    return current;
  }
  const updated = [...current, cleaned];
  writeStorage(KEYS.inventoryCategories, updated);
  return updated;
}

export function removeInventoryCategory(categoryName: string): string[] {
  const current = getInventoryCategories();
  if (current.length <= 1) return current;
  const updated = current.filter((c) => c !== categoryName);
  writeStorage(KEYS.inventoryCategories, updated);
  return updated;
}

// --- Mechanics ---

function computeMechanicInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '--';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getMechanics(): MechanicProfile[] {
  const list = readStorage<MechanicProfile[]>(KEYS.mechanics, DEFAULT_MECHANICS);
  return Array.isArray(list) ? list : DEFAULT_MECHANICS;
}

export function addMechanic(params: { name: string; specialty: string }): MechanicProfile[] {
  const name = params.name.trim();
  if (!name) return getMechanics();
  const specialty = params.specialty.trim() || 'Mecánica General';
  const current = getMechanics();
  if (current.some((m) => m.name.toLowerCase() === name.toLowerCase())) {
    return current;
  }
  const created: MechanicProfile = {
    id: `mech-${Date.now()}`,
    name,
    initials: computeMechanicInitials(name),
    specialty,
  };
  const updated = [...current, created];
  writeStorage(KEYS.mechanics, updated);
  return updated;
}

export function removeMechanic(mechanicId: string): MechanicProfile[] {
  const updated = getMechanics().filter((m) => m.id !== mechanicId);
  writeStorage(KEYS.mechanics, updated);
  return updated;
}

// --- Work Orders ---

export function getWorkOrders(): WorkOrder[] {
  const raw = readStorage<WorkOrder[]>(KEYS.orders, DEFAULT_WORK_ORDERS);
  return raw.map(hydrateOrder);
}

export function getWorkOrderById(orderId: string): WorkOrder | undefined {
  return getWorkOrders().find((o) => o.id === orderId || o.orderNumber === orderId);
}

export function saveWorkOrders(orders: WorkOrder[]): WorkOrder[] {
  const normalized = orders.map(hydrateOrder);
  writeStorage(KEYS.orders, normalized);
  return normalized;
}

export function updateWorkOrder(
  orderId: string,
  updater: (order: WorkOrder) => WorkOrder
): WorkOrder | undefined {
  const orders = getWorkOrders();
  let updatedOrder: WorkOrder | undefined;
  const next = orders.map((order) => {
    if (order.id !== orderId && order.orderNumber !== orderId) return order;
    updatedOrder = hydrateOrder(updater(order));
    return updatedOrder;
  });
  saveWorkOrders(next);
  return updatedOrder;
}

export function saveOrderDamages(orderId: string, damages: DamageMarker[]): WorkOrder | undefined {
  return updateWorkOrder(orderId, (order) => ({
    ...order,
    damages,
  }));
}

export function updateOrderTasks(orderId: string, tasks: OrderTask[]): WorkOrder | undefined {
  return updateWorkOrder(orderId, (order) => ({
    ...order,
    tasks,
    completedTasks: tasks.filter((t) => t.completed).length,
    totalTasks: Math.max(1, tasks.length),
  }));
}

export function assignOrderMechanic(orderId: string, mechanicName: string): WorkOrder | undefined {
  const found = getMechanics().find((m) => m.name === mechanicName);
  const initials = found?.initials ?? computeMechanicInitials(mechanicName);

  return updateWorkOrder(orderId, (order) => ({
    ...order,
    technicianName: mechanicName,
    technicianInitials: initials,
  }));
}

export function addPartToOrder(
  orderId: string,
  inventoryPartId: string,
  quantity = 1
): { order?: WorkOrder; inventory: InventoryPart[] } {
  const inventory = getInventory();
  const invItem = inventory.find((p) => p.id === inventoryPartId);
  if (!invItem || invItem.stock < quantity) {
    return { order: getWorkOrderById(orderId), inventory };
  }

  const nextInventory = inventory.map((p) =>
    p.id === inventoryPartId ? { ...p, stock: Math.max(0, p.stock - quantity) } : p
  );
  saveInventory(nextInventory);

  const updatedOrder = updateWorkOrder(orderId, (order) => {
    const existing = order.parts.find((p) => p.partId === inventoryPartId);
    const nextParts: OrderPart[] = existing
      ? order.parts.map((p) =>
          p.partId === inventoryPartId ? { ...p, quantity: p.quantity + quantity } : p
        )
      : [
          ...order.parts,
          {
            partId: invItem.id,
            sku: invItem.sku,
            name: invItem.name,
            unitLabel: invItem.unitLabel,
            unitPrice: invItem.unitPrice,
            quantity,
          },
        ];

    return {
      ...order,
      parts: nextParts,
    };
  });

  return { order: updatedOrder, inventory: nextInventory };
}

export function removePartFromOrder(
  orderId: string,
  partId: string
): { order?: WorkOrder; inventory: InventoryPart[] } {
  const currentOrder = getWorkOrderById(orderId);
  const removedPart = currentOrder?.parts.find((p) => p.partId === partId);

  let nextInventory = getInventory();
  if (removedPart) {
    nextInventory = nextInventory.map((p) =>
      p.id === partId ? { ...p, stock: p.stock + removedPart.quantity } : p
    );
    saveInventory(nextInventory);
  }

  const updatedOrder = updateWorkOrder(orderId, (order) => ({
    ...order,
    parts: order.parts.filter((p) => p.partId !== partId),
  }));

  return { order: updatedOrder, inventory: nextInventory };
}

export function authorizeWorkOrder(
  orderId: string,
  signatureDataUrl: string
): WorkOrder | undefined {
  return updateWorkOrder(orderId, (order) => ({
    ...order,
    stage: 'reparacion',
    bayLabel: order.bayLabel === 'Cotizando' || order.bayLabel === 'Espera' ? 'Bahía 2' : order.bayLabel,
    signatureDataUrl,
    authorizedAt: new Date().toISOString(),
  }));
}

export function setOrderStage(orderId: string, stage: OrderStage): WorkOrder | undefined {
  return updateWorkOrder(orderId, (order) => ({
    ...order,
    stage,
    bayLabel: STAGE_BAY_DEFAULTS[stage],
  }));
}

const NEXT_STAGE: Record<OrderStage, OrderStage | null> = {
  recepcion: 'diagnostico',
  diagnostico: 'reparacion',
  reparacion: 'entrega',
  entrega: null,
};

const STAGE_BAY_DEFAULTS: Record<OrderStage, string> = {
  recepcion: 'Bahía 1',
  diagnostico: 'Cotizando',
  reparacion: 'Bahía 3',
  entrega: 'Listo',
};

export function createWorkOrder(params: {
  vehicle: VehicleRecord;
  selectedServices: ServiceItem[];
  notes?: string;
}): WorkOrder {
  const orders = getWorkOrders();
  const nextNum = 93 + orders.length;
  const serviceNames = params.selectedServices.map((s) => s.name);
  const summary =
    [...serviceNames, params.notes?.trim()].filter(Boolean).join(' · ') ||
    'Inspección general de recepción';

  const mechanicsList = getMechanics();
  const assigned =
    mechanicsList.length > 0
      ? mechanicsList[orders.length % mechanicsList.length]
      : { name: 'Sin asignar', initials: '--' };

  const tasks: OrderTask[] =
    params.selectedServices.length > 0
      ? params.selectedServices.map((srv, idx) => ({
          id: `t-${Date.now()}-${idx}`,
          title: srv.name,
          durationMinutes: srv.durationMinutes,
          laborCost: srv.price,
          completed: false,
        }))
      : [
          {
            id: `t-${Date.now()}-0`,
            title: params.notes?.trim() || 'Inspección general de recepción',
            durationMinutes: 40,
            laborCost: 450,
            completed: false,
          },
        ];

  const newOrder: WorkOrder = {
    id: `ot-${Date.now()}`,
    orderNumber: `OT-2026-${String(nextNum).padStart(3, '0')}`,
    vehicleId: params.vehicle.id,
    plate: params.vehicle.plate,
    vehicleTitle: `${params.vehicle.make} ${params.vehicle.model} ${params.vehicle.year}`,
    ownerName: params.vehicle.ownerName,
    summary,
    stage: 'recepcion',
    bayLabel: 'Recepción',
    technicianName: assigned.name,
    technicianInitials: assigned.initials,
    completedTasks: 0,
    totalTasks: tasks.length,
    selectedServiceIds: params.selectedServices.map((s) => s.id),
    createdAt: new Date().toISOString(),
    damages: [],
    tasks,
    parts: [],
  };

  saveWorkOrders([newOrder, ...orders]);
  return newOrder;
}

export function advanceWorkOrderStage(orderId: string): {
  orders: WorkOrder[];
  deliveredToday: number;
} {
  const current = getWorkOrders();
  const target = current.find((o) => o.id === orderId);
  if (!target) {
    return { orders: current, deliveredToday: getDeliveredTodayCount() };
  }

  const nextStage = NEXT_STAGE[target.stage];
  if (!nextStage) {
    const remaining = current.filter((o) => o.id !== orderId);
    saveWorkOrders(remaining);
    const delivered = incrementDeliveredTodayCount();
    return { orders: remaining, deliveredToday: delivered };
  }

  const updated = current.map((o) => {
    if (o.id !== orderId) return o;
    const tasks =
      nextStage === 'entrega' ? o.tasks.map((t) => ({ ...t, completed: true })) : o.tasks;
    return {
      ...o,
      stage: nextStage,
      bayLabel: STAGE_BAY_DEFAULTS[nextStage],
      tasks,
      completedTasks: tasks.filter((t) => t.completed).length,
      totalTasks: Math.max(1, tasks.length),
    };
  });

  saveWorkOrders(updated);
  return { orders: updated, deliveredToday: getDeliveredTodayCount() };
}

export function getDeliveredTodayCount(): number {
  return readStorage<number>(KEYS.deliveredToday, DEFAULT_DELIVERED_TODAY);
}

export function incrementDeliveredTodayCount(): number {
  const next = getDeliveredTodayCount() + 1;
  writeStorage(KEYS.deliveredToday, next);
  return next;
}

// --- Completed Orders & Final Delivery Closure ---

export function getCompletedOrders(): CompletedOrderRecord[] {
  return readStorage<CompletedOrderRecord[]>(KEYS.completedOrders, DEFAULT_COMPLETED_ORDERS);
}

export function completeAndCloseOrder(params: {
  orderId: string;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  deliverySignatureDataUrl: string;
}): CompletedOrderRecord | undefined {
  const orders = getWorkOrders();
  const order = orders.find((o) => o.id === params.orderId || o.orderNumber === params.orderId);
  if (!order) return undefined;

  const laborTotal = order.tasks.reduce((sum, t) => sum + t.laborCost, 0);
  const partsTotal = order.parts.reduce((sum, p) => sum + p.unitPrice * p.quantity, 0);
  const subtotal = laborTotal + partsTotal;
  const ivaRate = getCurrencySettings().ivaRate;
  const ivaAmount = subtotal * ivaRate;
  const grandTotal = subtotal + ivaAmount;
  const billedHours = Number(
    (order.tasks.reduce((sum, t) => sum + t.durationMinutes, 0) / 60).toFixed(1)
  );

  const completedAt = new Date().toISOString();
  const dateLabel = new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(completedAt));

  // 1. Permanently append visit to the vehicle's history
  const vehicles = getVehicles();
  const targetVehicle = vehicles.find(
    (v) => v.id === order.vehicleId || v.plate === order.plate
  );
  if (targetVehicle) {
    const historyEntry: ServiceHistoryEntry = {
      id: `hist-${Date.now()}`,
      date: dateLabel,
      orderNumber: order.orderNumber,
      summary:
        order.tasks.map((t) => t.title).join(' · ') ||
        order.summary ||
        'Servicio completado',
      mileage: targetVehicle.mileage,
      totalCost: Math.round(grandTotal),
      technician: order.technicianName,
      paymentMethod: params.paymentMethod,
    };

    const updatedVehicles = vehicles.map((v) =>
      v.id === targetVehicle.id
        ? { ...v, history: [historyEntry, ...v.history] }
        : v
    );
    saveVehicles(updatedVehicles);
  }

  // 2. Save CompletedOrderRecord for Reports & Profitability
  const completedRecord: CompletedOrderRecord = {
    id: `cmp-${Date.now()}`,
    orderNumber: order.orderNumber,
    plate: order.plate,
    vehicleTitle: order.vehicleTitle,
    ownerName: order.ownerName,
    technicianName: order.technicianName,
    serviceNames: order.tasks.map((t) => t.title),
    laborTotal,
    partsTotal,
    ivaAmount,
    grandTotal,
    billedHours: Math.max(0.5, billedHours),
    paymentMethod: params.paymentMethod,
    paymentReference: params.paymentReference?.trim() || undefined,
    completedAt,
    deliverySignatureDataUrl: params.deliverySignatureDataUrl,
  };

  const currentCompleted = getCompletedOrders();
  writeStorage(KEYS.completedOrders, [completedRecord, ...currentCompleted]);

  // 3. Remove from active orders & increment deliveredToday
  saveWorkOrders(orders.filter((o) => o.id !== order.id));
  incrementDeliveredTodayCount();

  return completedRecord;
}
