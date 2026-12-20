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
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">Inscription</h1>
        <p className="mt-1 text-sm text-slate-600">
          Créez un compte étudiant en quelques secondes.
        </p>

        {error && (
          <p
            className="mt-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            role="alert"
          >
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="prenom"
                className="block text-sm font-medium text-slate-700"
              >
                Prénom
              </label>
              <input
                id="prenom"
                type="text"
                autoComplete="given-name"
                required
                value={fields.prenom}
                onChange={(event) => updateField("prenom", event.target.value)}
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
              {fieldErrors.prenom && (
                <p className="mt-1 text-sm text-red-600">
                  {fieldErrors.prenom}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="nom"
                className="block text-sm font-medium text-slate-700"
              >
                Nom
              </label>
              <input
                id="nom"
                type="text"
                autoComplete="family-name"
                required
                value={fields.nom}
                onChange={(event) => updateField("nom", event.target.value)}
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
              {fieldErrors.nom && (
                <p className="mt-1 text-sm text-red-600">{fieldErrors.nom}</p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-slate-700"
            >
              Adresse e-mail
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={fields.email}
              onChange={(event) => updateField("email", event.target.value)}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-sm text-red-600">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-slate-700"
            >
              Mot de passe
            </label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={fields.password}
              onChange={(event) => updateField("password", event.target.value)}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
            {fieldErrors.password && (
              <p className="mt-1 text-sm text-red-600">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="confirmation"
              className="block text-sm font-medium text-slate-700"
            >
              Confirmer le mot de passe
            </label>
            <input
              id="confirmation"
              type="password"
              autoComplete="new-password"
              required
              value={fields.confirmation}
              onChange={(event) =>
                updateField("confirmation", event.target.value)
              }
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
            {fieldErrors.confirmation && (
              <p className="mt-1 text-sm text-red-600">
                {fieldErrors.confirmation}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={pending}
            className="flex w-full items-center justify-center rounded bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
          >
            {pending ? "Création du compte…" : "Créer mon compte"}
          </button>

          {pending && <Spinner label="Création du compte…" />}
        </form>

        <p className="mt-4 text-center text-sm text-slate-600">
          Déjà un compte ?{" "}
          <Link to="/login" className="font-medium text-blue-700">
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  );
}
