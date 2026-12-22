import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AppShell from "./components/ui/AppShell";
import ErrorBoundary from "./components/ui/ErrorBoundary";
import ToastProvider from "./components/ui/ToastProvider";
import AuthProvider from "./context/AuthProvider";
import AccessDeniedPage from "./pages/AccessDeniedPage";
import EspaceGestionPage from "./pages/gestion/EspaceGestionPage";
import GestionReservationsPage from "./pages/gestion/GestionReservationsPage";
import GestionSallesPage from "./pages/gestion/GestionSallesPage";
import GestionUtilisateursPage from "./pages/gestion/GestionUtilisateursPage";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import NotFoundPage from "./pages/NotFoundPage";
import RegisterPage from "./pages/RegisterPage";
import SalleDetailPage from "./pages/SalleDetailPage";
import SallesPage from "./pages/SallesPage";
import RoleRoute from "./routes/RoleRoute";

const GESTIONNAIRE = ["GESTIONNAIRE"];

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route element={<AppShell />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/salles" element={<SallesPage />} />
                <Route path="/salles/:id" element={<SalleDetailPage />} />
                <Route path="/403" element={<AccessDeniedPage />} />
                <Route path="/accueil" element={<Navigate to="/" replace />} />

                <Route
                  path="/gestion"
                  element={
                    <RoleRoute roles={GESTIONNAIRE}>
                      <EspaceGestionPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/gestion/salles"
                  element={
                    <RoleRoute roles={GESTIONNAIRE}>
                      <GestionSallesPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/gestion/reservations"
                  element={
                    <RoleRoute roles={GESTIONNAIRE}>
                      <GestionReservationsPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/gestion/utilisateurs"
                  element={
                    <RoleRoute roles={GESTIONNAIRE} staff>
                      <GestionUtilisateursPage />
                    </RoleRoute>
                  }
                />

                {/* Exemple pour les pages membre (US-15) :
                    <Route path="/mes-reservations" element={
                      <ProtectedRoute>
                        <MesReservationsPage />
                      </ProtectedRoute>
                    } /> */}

                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
