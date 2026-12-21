import { KeyRound, LogIn, Mail, Sparkles } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getApiErrorMessage, getFieldErrors } from "../api/errors";
import Alert from "../components/ui/Alert";
import AuthSplitLayout from "../components/ui/AuthSplitLayout";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import Spinner from "../components/ui/Spinner";
import { useAuth } from "../context/auth-context";

const DEMO_ACCOUNTS = [
  {
    label: "Étudiant",
    email: "etudiant@demo.dz",
    password: "Demo12345!",
  },
  {
    label: "Gestionnaire",
    email: "gestionnaire@demo.dz",
    password: "Demo12345!",
  },
];

const SHOW_DEMO = import.meta.env.DEV || import.meta.env.VITE_DEMO === "true";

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

  function fillDemo(account) {
    setError(null);
    setFieldErrors({});
    setEmail(account.email);
    setPassword(account.password);
  }

  return (
    <AuthSplitLayout
      eyebrow="Espace membre"
      title="Reprenez vos réservations là où vous les avez laissées."
      subtitle="Connectez-vous pour consulter vos créneaux, réserver une salle ou gérer vos salles."
    >
      <div className="rounded-panel border border-line bg-surface p-7 shadow-card sm:p-8">
        <h1 className="text-xl font-bold text-ink">Connexion</h1>
        <p className="mt-1.5 text-sm text-muted">
          Accédez à votre compte DZ‑Cowork.
        </p>

        {notice && (
          <Alert variant="success" className="mt-5">
            {notice}
          </Alert>
        )}

        {error && (
          <Alert variant="error" className="mt-5">
            {error}
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Input
            label="Adresse e-mail"
            type="email"
            autoComplete="email"
            required
            placeholder="vous@univ.dz"
            icon={Mail}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={fieldErrors.email}
          />

          <Input
            label="Mot de passe"
            type="password"
            autoComplete="current-password"
            required
            placeholder="••••••••"
            icon={KeyRound}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={fieldErrors.password}
          />

          <Button type="submit" disabled={pending} className="w-full" size="lg">
            {pending ? (
              "Connexion en cours…"
            ) : (
              <>
                <LogIn size={16} aria-hidden="true" />
                Se connecter
              </>
            )}
          </Button>

          {pending && <Spinner label="Connexion…" className="py-2" />}
        </form>

        {SHOW_DEMO && (
          <div className="mt-6 rounded-control border border-dashed border-sand/50 bg-sand-soft/50 p-4">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-sand-deep">
              <Sparkles size={13} aria-hidden="true" />
              Comptes de démonstration
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => fillDemo(account)}
                  className="rounded-full border border-sand/50 bg-surface px-3.5 py-1.5 text-xs font-medium text-ink transition hover:border-ink/30 hover:bg-white"
                >
                  {account.label} · un clic
                </button>
              ))}
            </div>
            <p className="mt-2 text-[0.6875rem] leading-relaxed text-muted">
              Remplit le formulaire automatiquement (comptes créés par le script
              de seed).
            </p>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-muted">
          Pas encore de compte ?{" "}
          <Link
            to="/register"
            className="font-semibold text-ink underline decoration-sand decoration-2 underline-offset-4"
          >
            S'inscrire
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}
