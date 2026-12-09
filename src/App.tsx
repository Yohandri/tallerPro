import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { DashboardPage } from './pages/DashboardPage';
import { DeliveryPage } from './pages/DeliveryPage';
import { InspectionPage } from './pages/InspectionPage';
import { InventoryPage } from './pages/InventoryPage';
import { QuoteApprovalPage } from './pages/QuoteApprovalPage';
import { ReceptionPage } from './pages/ReceptionPage';
import { ReportsPage } from './pages/ReportsPage';
import { ServicesCatalogPage } from './pages/ServicesCatalogPage';
import { WorkOrderPage } from './pages/WorkOrderPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/recepcion" element={<ReceptionPage />} />
        <Route path="/servicios" element={<ServicesCatalogPage />} />
        <Route path="/inventario" element={<InventoryPage />} />
        <Route path="/reportes" element={<ReportsPage />} />
        <Route path="/inspeccion/:ordenId" element={<InspectionPage />} />
        <Route path="/orden/:ordenId" element={<WorkOrderPage />} />
        <Route path="/presupuesto/:ordenId" element={<QuoteApprovalPage />} />
        <Route path="/entrega/:ordenId" element={<DeliveryPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
}
