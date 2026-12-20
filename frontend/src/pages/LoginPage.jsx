import { AlertCircle, KeyRound, LogIn, Mail } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getApiErrorMessage, getFieldErrors } from "../api/errors";
import Spinner from "../components/Spinner";
import { useAuth } from "../context/auth-context";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [pending, setPending] = useState(false);

  const notice = location.state?.notice;
  const redirectTo = location.state?.from;

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    setPending(true);

    try {
      const user = await login(email, password);
      const target =
        redirectTo ?? (user.role === "GESTIONNAIRE" ? "/gestion" : "/");
      navigate(target, { replace: true });
    } catch (requestError) {
      setFieldErrors(getFieldErrors(requestError));
      setError(getApiErrorMessage(requestError));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="card overflow-hidden">
        <div className="bg-brand-gradient px-6 py-5 text-white">
          <span className="flex size-10 items-center justify-center rounded-xl bg-white/20 ring-1 ring-white/30">
            <LogIn size={18} aria-hidden="true" />
          </span>
          <h1 className="mt-3 font-display text-xl font-extrabold">
            Bon retour parmi nous
          </h1>
          <p className="text-sm text-white/85">
            Connectez-vous pour retrouver vos réservations.
          </p>
        </div>

        <div className="p-6">
          {notice && (
            <div className="alert alert-success mb-4" role="status">
              {notice}
            </div>
          )}

          {error && (
            <div className="alert alert-error mb-4" role="alert">
              <AlertCircle
                size={16}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="label">
                Adresse e-mail
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="vous@univ.dz"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="input pl-9"
                />
              </div>
              {fieldErrors.email && (
                <p className="field-error">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="label">
                Mot de passe
              </label>
              <div className="relative">
                <KeyRound
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="input pl-9"
                />
              </div>
              {fieldErrors.password && (
                <p className="field-error">{fieldErrors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={pending}
              className="btn btn-primary btn-block"
            >
              {pending ? "Connexion en cours…" : "Se connecter"}
            </button>

            {pending && <Spinner label="Connexion…" className="py-4" />}
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            Pas encore de compte ?{" "}
            <Link
              to="/register"
              className="font-semibold text-brand-600 hover:text-brand-700"
            >
              S'inscrire
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
