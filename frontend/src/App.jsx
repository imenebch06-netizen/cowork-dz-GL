import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import AuthProvider from "./context/AuthProvider";
import AccessDeniedPage from "./pages/AccessDeniedPage";
import EspaceGestionPage from "./pages/gestion/EspaceGestionPage";
import GestionReservationsPage from "./pages/gestion/GestionReservationsPage";
import GestionSallesPage from "./pages/gestion/GestionSallesPage";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import NotFoundPage from "./pages/NotFoundPage";
import RegisterPage from "./pages/RegisterPage";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/403" element={<AccessDeniedPage />} />

            <Route
              path="/gestion"
              element={
                <ProtectedRoute requireGestionnaire>
                  <EspaceGestionPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/gestion/salles"
              element={
                <ProtectedRoute requireGestionnaire>
                  <GestionSallesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/gestion/reservations"
              element={
                <ProtectedRoute requireGestionnaire>
                  <GestionReservationsPage />
                </ProtectedRoute>
              }
            />

            <Route path="/accueil" element={<Navigate to="/" replace />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
