import { AlertCircle, Mail, KeyRound, User, UserPlus } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getApiErrorMessage, getFieldErrors } from "../api/errors";
import Spinner from "../components/Spinner";
import { useAuth } from "../context/auth-context";

const INITIAL_FIELDS = {
  nom: "",
  prenom: "",
  email: "",
  password: "",
  confirmation: "",
};

function Field({ id, label, icon: Icon, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="relative">
        <Icon
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        {children}
      </div>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}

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
    <div className="mx-auto max-w-md">
      <div className="card overflow-hidden">
        <div className="bg-brand-gradient px-6 py-5 text-white">
          <span className="flex size-10 items-center justify-center rounded-xl bg-white/20 ring-1 ring-white/30">
            <UserPlus size={18} aria-hidden="true" />
          </span>
          <h1 className="mt-3 font-display text-xl font-extrabold">
            Créer un compte
          </h1>
          <p className="text-sm text-white/85">
            Inscription étudiant en moins d'une minute.
          </p>
        </div>

        <div className="p-6">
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
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                id="prenom"
                label="Prénom"
                icon={User}
                error={fieldErrors.prenom}
              >
                <input
                  id="prenom"
                  type="text"
                  autoComplete="given-name"
                  required
                  placeholder="Sonia"
                  value={fields.prenom}
                  onChange={(event) =>
                    updateField("prenom", event.target.value)
                  }
                  className="input pl-9"
                />
              </Field>

              <Field id="nom" label="Nom" icon={User} error={fieldErrors.nom}>
                <input
                  id="nom"
                  type="text"
                  autoComplete="family-name"
                  required
                  placeholder="Benali"
                  value={fields.nom}
                  onChange={(event) => updateField("nom", event.target.value)}
                  className="input pl-9"
                />
              </Field>
            </div>

            <Field
              id="email"
              label="Adresse e-mail"
              icon={Mail}
              error={fieldErrors.email}
            >
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                placeholder="vous@univ.dz"
                value={fields.email}
                onChange={(event) => updateField("email", event.target.value)}
                className="input pl-9"
              />
            </Field>

            <Field
              id="password"
              label="Mot de passe"
              icon={KeyRound}
              error={fieldErrors.password}
            >
              <input
                id="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                placeholder="8 caractères minimum"
                value={fields.password}
                onChange={(event) =>
                  updateField("password", event.target.value)
                }
                className="input pl-9"
              />
            </Field>

            <Field
              id="confirmation"
              label="Confirmer le mot de passe"
              icon={KeyRound}
              error={fieldErrors.confirmation}
            >
              <input
                id="confirmation"
                type="password"
                autoComplete="new-password"
                required
                placeholder="••••••••"
                value={fields.confirmation}
                onChange={(event) =>
                  updateField("confirmation", event.target.value)
                }
                className="input pl-9"
              />
            </Field>

            <button
              type="submit"
              disabled={pending}
              className="btn btn-primary btn-block"
            >
              {pending ? "Création du compte…" : "Créer mon compte"}
            </button>

            {pending && (
              <Spinner label="Création du compte…" className="py-4" />
            )}
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            Déjà un compte ?{" "}
            <Link
              to="/login"
              className="font-semibold text-brand-600 hover:text-brand-700"
            >
              Se connecter
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
