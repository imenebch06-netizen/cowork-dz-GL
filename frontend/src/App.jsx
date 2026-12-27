import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AppShell from "./components/ui/AppShell";
import ErrorBoundary from "./components/ui/ErrorBoundary";
import ToastProvider from "./components/ui/ToastProvider";
import AuthProvider from "./context/AuthProvider";
import AccessDeniedPage from "./pages/AccessDeniedPage";
import AdministrationPage from "./pages/administration/AdministrationPage";
import UtilisateurDetailPage from "./pages/administration/UtilisateurDetailPage";
import UtilisateursAdminPage from "./pages/administration/UtilisateursAdminPage";
import DevenirGestionnairePage from "./pages/DevenirGestionnairePage";
import EspaceGestionPage from "./pages/gestion/EspaceGestionPage";
import GestionReservationsPage from "./pages/gestion/GestionReservationsPage";
import GestionSallesPage from "./pages/gestion/GestionSallesPage";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import MonEspacePage from "./pages/MonEspacePage";
import NotFoundPage from "./pages/NotFoundPage";
import RechercheDisponibilitePage from "./pages/salles/RechercheDisponibilitePage";
import RegisterPage from "./pages/RegisterPage";
import ReserverPage from "./pages/ReserverPage";
import SalleDetailPage from "./pages/SalleDetailPage";
import SallesPage from "./pages/SallesPage";
import ProtectedRoute from "./routes/ProtectedRoute";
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
                <Route
                  path="/salles/disponibilite"
                  element={<RechercheDisponibilitePage />}
                />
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
                  path="/reserver/:id"
                  element={
                    <ProtectedRoute>
                      <ReserverPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/mon-espace"
                  element={
                    <ProtectedRoute>
                      <MonEspacePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/devenir-gestionnaire"
                  element={
                    <ProtectedRoute>
                      <DevenirGestionnairePage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/administration"
                  element={
                    <RoleRoute admin>
                      <AdministrationPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/administration/utilisateurs"
                  element={
                    <RoleRoute admin>
                      <UtilisateursAdminPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/administration/utilisateurs/:id"
                  element={
                    <RoleRoute admin>
                      <UtilisateurDetailPage />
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
