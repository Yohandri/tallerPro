import { useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { DashboardPage } from './pages/DashboardPage';
import { DeliveryPage } from './pages/DeliveryPage';
import { InspectionPage } from './pages/InspectionPage';
import { InventoryPage } from './pages/InventoryPage';
import { LoginPage } from './pages/LoginPage';
import { QuoteApprovalPage } from './pages/QuoteApprovalPage';
import { ReceptionPage } from './pages/ReceptionPage';
import { ReportsPage } from './pages/ReportsPage';
import { ServicesCatalogPage } from './pages/ServicesCatalogPage';
import { SettingsPage } from './pages/SettingsPage';
import { WorkOrderPage } from './pages/WorkOrderPage';
import { getCurrentUser, logoutLocalUser } from './services/auth';
import type { LocalUser } from './types/auth';

export default function App() {
  const [currentUser, setCurrentUser] = useState<LocalUser | null>(() => getCurrentUser());

  const handleLogout = () => {
    logoutLocalUser();
    setCurrentUser(null);
  };

  if (!currentUser) {
    return <LoginPage onAuthenticated={(user) => setCurrentUser(user)} />;
  }

  return (
    <Routes>
      <Route element={<Layout currentUser={currentUser} onLogout={handleLogout} />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/recepcion" element={<ReceptionPage />} />
        <Route path="/servicios" element={<ServicesCatalogPage />} />
        <Route path="/inventario" element={<InventoryPage />} />
        <Route path="/reportes" element={<ReportsPage />} />
        <Route path="/configuracion" element={<SettingsPage />} />
        <Route path="/inspeccion/:ordenId" element={<InspectionPage />} />
        <Route path="/orden/:ordenId" element={<WorkOrderPage />} />
        <Route path="/presupuesto/:ordenId" element={<QuoteApprovalPage />} />
        <Route path="/entrega/:ordenId" element={<DeliveryPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
}
