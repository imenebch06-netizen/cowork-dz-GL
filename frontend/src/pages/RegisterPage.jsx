import { KeyRound, Mail, User, UserPlus } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getApiErrorMessage, getFieldErrors } from "../api/errors";
import Alert from "../components/ui/Alert";
import AuthSplitLayout from "../components/ui/AuthSplitLayout";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import Spinner from "../components/ui/Spinner";
import { useAuth } from "../context/auth-context";

const INITIAL_FIELDS = {
  nom: "",
  prenom: "",
  email: "",
  password: "",
  confirmation: "",
};

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fields, setFields] = useState(INITIAL_FIELDS);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [pending, setPending] = useState(false);

  function updateField(name, value) {
    setFields((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});

    if (fields.password !== fields.confirmation) {
      setFieldErrors({
        confirmation: "Les deux mots de passe ne correspondent pas.",
      });
      return;
    }

    setPending(true);

    try {
      await register({
        nom: fields.nom.trim(),
        prenom: fields.prenom.trim(),
        email: fields.email.trim(),
        password: fields.password,
      });
      navigate("/login", {
        replace: true,
        state: {
          notice:
            "Votre compte a été créé. Vous pouvez maintenant vous connecter.",
        },
      });
    } catch (requestError) {
      setFieldErrors(getFieldErrors(requestError));
      setError(getApiErrorMessage(requestError));
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthSplitLayout
      eyebrow="Nouveau compte"
      title="Créez votre compte étudiant en moins d'une minute."
      subtitle="Inscription gratuite : réservez vos salles d'étude et suivez vos réservations."
    >
      <div className="rounded-panel border border-line bg-surface p-7 shadow-card sm:p-8">
        <h1 className="text-xl font-bold text-ink">Inscription</h1>
        <p className="mt-1.5 text-sm text-muted">
          Rejoignez DZ‑Cowork avec votre adresse e-mail.
        </p>

        {error && (
          <Alert variant="error" className="mt-5">
            {error}
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Prénom"
              type="text"
              autoComplete="given-name"
              required
              placeholder="Sonia"
              icon={User}
              value={fields.prenom}
              onChange={(event) => updateField("prenom", event.target.value)}
              error={fieldErrors.prenom}
            />
            <Input
              label="Nom"
              type="text"
              autoComplete="family-name"
              required
              placeholder="Benali"
              icon={User}
              value={fields.nom}
              onChange={(event) => updateField("nom", event.target.value)}
              error={fieldErrors.nom}
            />
          </div>

          <Input
            label="Adresse e-mail"
            type="email"
            autoComplete="email"
            required
            placeholder="vous@univ.dz"
            icon={Mail}
            value={fields.email}
            onChange={(event) => updateField("email", event.target.value)}
            error={fieldErrors.email}
          />

          <Input
            label="Mot de passe"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            placeholder="8 caractères minimum"
            icon={KeyRound}
            hint="8 caractères minimum, chiffres et majuscules recommandés."
            value={fields.password}
            onChange={(event) => updateField("password", event.target.value)}
            error={fieldErrors.password}
          />

          <Input
            label="Confirmer le mot de passe"
            type="password"
            autoComplete="new-password"
            required
            placeholder="••••••••"
            icon={KeyRound}
            value={fields.confirmation}
            onChange={(event) =>
              updateField("confirmation", event.target.value)
            }
            error={fieldErrors.confirmation}
          />

          <Button type="submit" disabled={pending} className="w-full" size="lg">
            {pending ? (
              "Création du compte…"
            ) : (
              <>
                <UserPlus size={16} aria-hidden="true" />
                Créer mon compte
              </>
            )}
          </Button>

          {pending && <Spinner label="Création du compte…" className="py-2" />}
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          Déjà un compte ?{" "}
          <Link
            to="/login"
            className="font-semibold text-ink underline decoration-sand decoration-2 underline-offset-4"
          >
            Se connecter
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}
