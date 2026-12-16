import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useStore } from "./lib/store";
import { useI18n } from "./lib/useI18n";
import { StudentLayout, AdminLayout } from "./components/Layout";
import Login from "./pages/Login";
import Home from "./pages/Home";
import Catalog from "./pages/Catalog";
import ResourceDetail from "./pages/ResourceDetail";
import Cart from "./pages/Cart";
import Confirmation from "./pages/Confirmation";
import MyReservations from "./pages/MyReservations";
import ReservationDetail from "./pages/ReservationDetail";
import AdminRequests from "./pages/admin/Requests";
import AdminRequestDetail from "./pages/admin/RequestDetail";
import AdminInventory from "./pages/admin/Inventory";
import AdminUsers from "./pages/admin/Users";
import AdminReports from "./pages/admin/Reports";
import { Button } from "./components/ui";
import { LogoMark } from "./components/Icon";

function RequireStudent({ children }) {
  const { currentUser, state } = useStore();
  if (!currentUser) return <Navigate to="/login" replace />;
  if (currentUser.role === "admin" && state.session.view === "admin") {
    return <Navigate to="/admin/solicitudes" replace />;
  }
  return children;
}

function RequireAdmin({ children }) {
  const { currentUser, isAdminView } = useStore();
  if (!currentUser) return <Navigate to="/login" replace />;
  if (!isAdminView) return <Navigate to="/inicio" replace />;
  return children;
}

function HomeRedirect() {
  const { currentUser, isAdminView } = useStore();
  if (!currentUser) return <Navigate to="/login" replace />;
  return <Navigate to={isAdminView ? "/admin/solicitudes" : "/inicio"} replace />;
}

function NotFound() {
  const { currentUser, isAdminView } = useStore();
  const { t } = useI18n();
  return (
    <div className="not-found-page">
      <div className="not-found-card">
        <span className="not-found-brand"><LogoMark size={34} /> COCOA</span>
        <p className="eyebrow">404</p>
        <h1>{t("No encontramos esa página.")}</h1>
        <p>{t("Revisa la dirección o vuelve al inicio del prototipo.")}</p>
        <Button
          icon="home"
          onClick={() => {
            window.location.hash = currentUser ? (isAdminView ? "#/admin/solicitudes" : "#/inicio") : "#/login";
          }}
        >
          {t("Volver al inicio")}
        </Button>
      </div>
    </div>
  );
}

export default function App() {
  const { ready } = useStore();
  const { t } = useI18n();
  // Con Supabase se espera a recuperar la sesión antes de decidir la ruta.
  if (!ready) {
    return (
      <div className="f-boot" role="status">
        <LogoMark size={34} />
        <span>{t("Cargando COCOA Reserva…")}</span>
      </div>
    );
  }
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<HomeRedirect />} />
      <Route
        element={
          <RequireStudent>
            <StudentLayout />
          </RequireStudent>
        }
      >
        <Route path="/inicio" element={<Home />} />
        <Route path="/catalogo" element={<Catalog />} />
        <Route path="/catalogo/:resourceId" element={<ResourceDetail />} />
        <Route path="/carrito" element={<Cart />} />
        <Route path="/solicitud/enviada/:id" element={<Confirmation />} />
        <Route path="/mis-reservas" element={<MyReservations />} />
        <Route path="/mis-reservas/:id" element={<ReservationDetail />} />
        <Route path="/reservar" element={<Navigate to="/catalogo" replace />} />
      </Route>
      <Route
        path="/admin"
        element={
          <RequireAdmin>
            <AdminLayout />
          </RequireAdmin>
        }
      >
        <Route index element={<Navigate to="/admin/solicitudes" replace />} />
        <Route path="solicitudes" element={<AdminRequests />}>
          <Route index element={<AdminRequestDetail />} />
          <Route path=":id" element={<AdminRequestDetail />} />
        </Route>
        <Route path="inventario" element={<AdminInventory />} />
        <Route path="usuarios" element={<AdminUsers />} />
        <Route path="reportes" element={<AdminReports />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
