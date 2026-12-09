export type OrderStage = 'recepcion' | 'diagnostico' | 'reparacion' | 'entrega';

export type ServiceCategory =
  | 'Mantenimiento'
  | 'Mecánica General'
  | 'Electrónica'
  | 'Cauchos/Frenos';

export type EngineType = 'Gasolina' | 'Diésel' | 'Híbrido' | 'Eléctrico';

export type DamageType =
  | 'Rayón'
  | 'Abolladura'
  | 'Falta pieza'
  | 'Cristal roto'
  | 'Desgaste';

export type DiagramView = 'Vista superior' | 'Vista lateral derecha';

export type InventoryCategory =
  | 'Filtros'
  | 'Frenos'
  | 'Lubricantes'
  | 'Suspensión'
  | 'Eléctrico'
  | 'Electrónica';

export type PaymentMethod =
  | 'Efectivo'
  | 'Tarjeta'
  | 'Transferencia / Pago Móvil'
  | 'Mixto';

export interface DamageMarker {
  id: string;
  number: number;
  view: DiagramView;
  xPercent: number;
  yPercent: number;
  zoneLabel: string;
  damageType: DamageType;
  note: string;
  photoDataUrl?: string;
}

export interface OrderTask {
  id: string;
  title: string;
  durationMinutes: number;
  laborCost: number;
  completed: boolean;
}

export interface InventoryPart {
  id: string;
  sku: string;
  name: string;
  brand: string;
  shelf: string;
  category: InventoryCategory;
  unitLabel: string;
  unitPrice: number;
  stock: number;
  minStock: number;
}

export interface OrderPart {
  partId: string;
  sku: string;
  name: string;
  unitLabel: string;
  unitPrice: number;
  quantity: number;
}

export interface MechanicProfile {
  id: string;
  name: string;
  initials: string;
  specialty: string;
}

export interface ServiceItem {
  id: string;
  name: string;
  category: ServiceCategory;
  durationMinutes: number;
  price: number;
  icon: string;
  active: boolean;
}

export interface ServiceHistoryEntry {
  id: string;
  date: string;
  orderNumber: string;
  summary: string;
  mileage: number;
  totalCost: number;
  technician: string;
  paymentMethod?: PaymentMethod;
}

export interface VehicleRecord {
  id: string;
  plate: string;
  make: string;
  model: string;
  year: number;
  color: string;
  bodyType: string;
  engineType: EngineType;
  mileage: number;
  ownerName: string;
  ownerPhone: string;
  ownerEmail?: string;
  history: ServiceHistoryEntry[];
}

export interface WorkOrder {
  id: string;
  orderNumber: string;
  vehicleId: string;
  plate: string;
  vehicleTitle: string;
  ownerName: string;
  summary: string;
  stage: OrderStage;
  bayLabel: string;
  technicianName: string;
  technicianInitials: string;
  completedTasks: number;
  totalTasks: number;
  featured?: boolean;
  selectedServiceIds: string[];
  createdAt: string;
  damages: DamageMarker[];
  tasks: OrderTask[];
  parts: OrderPart[];
  authorizedAt?: string;
  signatureDataUrl?: string;
}

export interface CompletedOrderRecord {
  id: string;
  orderNumber: string;
  plate: string;
  vehicleTitle: string;
  ownerName: string;
  technicianName: string;
  serviceNames: string[];
  laborTotal: number;
  partsTotal: number;
  ivaAmount: number;
  grandTotal: number;
  billedHours: number;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  completedAt: string; // ISO string
  deliverySignatureDataUrl?: string;
}
