import { Save, X } from "lucide-react";
import { useState } from "react";
import { updateMe } from "../../api/auth";
import { getApiErrorMessage, getFieldErrors } from "../../api/errors";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import Card from "../ui/Card";
import Input from "../ui/Input";

function initialForm(user) {
  return {
    prenom: user?.prenom ?? "",
    nom: user?.nom ?? "",
    email: user?.email ?? "",
    occupation: user?.occupation ?? "",
    adresse: user?.adresse ?? "",
    telephone: user?.telephone ?? "",
    age: user?.age != null ? String(user.age) : "",
    etudes: user?.etudes ?? "",
  };
}

export default function ProfileForm({ user, onSaved, onCancel }) {
  const [form, setForm] = useState(() => initialForm(user));
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  function updateField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const age = form.age === "" ? null : Number(form.age);
    if (age !== null && (Number.isNaN(age) || age < 1 || age > 120)) {
      setFieldErrors({ age: "L'âge doit être compris entre 1 et 120 ans." });
      return;
    }

    const payload = {
      prenom: form.prenom.trim(),
      nom: form.nom.trim(),
      email: form.email.trim(),
      occupation: form.occupation.trim(),
      adresse: form.adresse.trim(),
      telephone: form.telephone.trim(),
      etudes: form.etudes.trim(),
      age,
    };

    setSaving(true);
    try {
      const updated = await updateMe(payload);
      onSaved(updated);
    } catch (error) {
      setFieldErrors(getFieldErrors(error));
      setFormError(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="border-line-strong/70">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sand-deep">
            Profil
          </p>
          <h2 className="mt-1 font-display text-lg font-semibold text-ink">
            Modifier mon profil
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Ces informations sont visibles uniquement par vous et les
            administrateurs de la plateforme.
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onCancel}
          disabled={saving}
        >
          <X size={14} aria-hidden="true" />
          Fermer
        </Button>
      </div>

      {formError && (
        <Alert variant="error" className="mt-4">
          {formError}
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Prénom"
            required
            value={form.prenom}
            onChange={(event) => updateField("prenom", event.target.value)}
            error={fieldErrors.prenom}
          />
          <Input
            label="Nom"
            required
            value={form.nom}
            onChange={(event) => updateField("nom", event.target.value)}
            error={fieldErrors.nom}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Adresse e-mail"
            type="email"
            required
            autoComplete="email"
            value={form.email}
            onChange={(event) => updateField("email", event.target.value)}
            error={fieldErrors.email}
          />
          <Input
            label="Téléphone"
            type="tel"
            autoComplete="tel"
            placeholder="+213 555 00 00 00"
            value={form.telephone}
            onChange={(event) => updateField("telephone", event.target.value)}
            error={fieldErrors.telephone}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Occupation"
            placeholder="Ex. : étudiant, développeur…"
            value={form.occupation}
            onChange={(event) => updateField("occupation", event.target.value)}
            error={fieldErrors.occupation}
          />
          <Input
            label="Âge"
            type="number"
            min="1"
            max="120"
            placeholder="Ex. : 21"
            value={form.age}
            onChange={(event) => updateField("age", event.target.value)}
            error={fieldErrors.age}
          />
        </div>

        <Input
          label="Études (établissement / domaine)"
          placeholder="Ex. : Université d'Alger — informatique"
          value={form.etudes}
          onChange={(event) => updateField("etudes", event.target.value)}
          error={fieldErrors.etudes}
        />

        <Input
          label="Adresse"
          placeholder="Ville, quartier, rue…"
          value={form.adresse}
          onChange={(event) => updateField("adresse", event.target.value)}
          error={fieldErrors.adresse}
        />

        <div className="flex flex-wrap gap-2 border-t border-line pt-4">
          <Button type="submit" disabled={saving}>
            <Save size={15} aria-hidden="true" />
            {saving ? "Enregistrement…" : "Enregistrer le profil"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={onCancel}
            disabled={saving}
          >
            Annuler
          </Button>
        </div>
      </form>
    </Card>
  );
}
