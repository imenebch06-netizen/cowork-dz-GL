import { Briefcase, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import {
  createExperience,
  deleteExperience,
  fetchExperiences,
  updateExperience,
} from "../../api/experiences";
import { getApiErrorMessage, getFieldErrors } from "../../api/errors";
import Alert from "../ui/Alert";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import Card from "../ui/Card";
import Input from "../ui/Input";
import Spinner from "../ui/Spinner";
import Textarea from "../ui/Textarea";
import { useToast } from "../ui/toast-context";

const EMPTY_FORM = {
  poste: "",
  entreprise: "",
  date_debut: "",
  date_fin: "",
  description: "",
};

function formatMois(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("fr-DZ", {
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

function formatPeriode(dateDebut, dateFin) {
  const debut = formatMois(dateDebut);
  const fin = dateFin ? formatMois(dateFin) : "Aujourd'hui";
  return `${debut} — ${fin}`;
}

export default function ExperienceManager({ experiences, onChange }) {
  const { show } = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  function updateField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(experience) {
    setEditingId(experience.id);
    setForm({
      poste: experience.poste ?? "",
      entreprise: experience.entreprise ?? "",
      date_debut: experience.date_debut ?? "",
      date_fin: experience.date_fin ?? "",
      description: experience.description ?? "",
    });
    setFieldErrors({});
    setFormError(null);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setFormError(null);
  }

  async function rechargerExperiences() {
    const data = await fetchExperiences();
    onChange(data);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (!form.poste.trim() || !form.entreprise.trim() || !form.date_debut) {
      setFieldErrors({
        ...(form.poste.trim() ? {} : { poste: "Le poste est obligatoire." }),
        ...(form.entreprise.trim()
          ? {}
          : { entreprise: "L'entreprise est obligatoire." }),
        ...(form.date_debut
          ? {}
          : { date_debut: "La date de début est obligatoire." }),
      });
      return;
    }

    const payload = {
      poste: form.poste.trim(),
      entreprise: form.entreprise.trim(),
      date_debut: form.date_debut,
      date_fin: form.date_fin || null,
      description: form.description.trim(),
    };

    setSaving(true);
    try {
      if (editingId) {
        await updateExperience(editingId, payload);
        show("Expérience mise à jour.", "success");
      } else {
        await createExperience(payload);
        show("Expérience ajoutée à votre profil.", "success");
      }
      await rechargerExperiences();
      closeForm();
    } catch (error) {
      setFieldErrors(getFieldErrors(error));
      setFormError(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(experience) {
    if (
      !window.confirm(
        `Supprimer l'expérience « ${experience.poste} » chez ${experience.entreprise} ?`
      )
    ) {
      return;
    }
    setDeletingId(experience.id);
    try {
      await deleteExperience(experience.id);
      await rechargerExperiences();
      show("Expérience supprimée.", "success");
    } catch (error) {
      show(getApiErrorMessage(error), "error");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <Card padded={false} className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-4">
        <div>
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-ink">
            <Briefcase size={16} aria-hidden="true" />
            Mes expériences
          </h2>
          <p className="mt-1 text-xs text-muted">
            Stages, emplois et expériences professionnelles structurés.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="neutral">{experiences.length}</Badge>
          <Button
            size="sm"
            variant={formOpen ? "secondary" : "primary"}
            onClick={formOpen ? closeForm : openCreate}
          >
            {formOpen ? (
              <>
                <X size={14} aria-hidden="true" />
                Fermer
              </>
            ) : (
              <>
                <Plus size={14} aria-hidden="true" />
                Ajouter
              </>
            )}
          </Button>
        </div>
      </div>

      {formOpen && (
        <div className="border-b border-line bg-canvas-soft/60 px-6 py-5">
          {formError && (
            <Alert variant="error" className="mb-4">
              {formError}
            </Alert>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Poste"
                required
                placeholder="Ex. : développeur stagiaire"
                value={form.poste}
                onChange={(event) => updateField("poste", event.target.value)}
                error={fieldErrors.poste}
              />
              <Input
                label="Entreprise"
                required
                placeholder="Ex. : Tech DZ"
                value={form.entreprise}
                onChange={(event) =>
                  updateField("entreprise", event.target.value)
                }
                error={fieldErrors.entreprise}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Date de début"
                type="date"
                required
                value={form.date_debut}
                onChange={(event) =>
                  updateField("date_debut", event.target.value)
                }
                error={fieldErrors.date_debut}
              />
              <Input
                label="Date de fin"
                type="date"
                value={form.date_fin}
                onChange={(event) =>
                  updateField("date_fin", event.target.value)
                }
                error={fieldErrors.date_fin}
                hint="Laisser vide si l'expérience est en cours."
              />
            </div>

            <Textarea
              label="Description"
              rows={3}
              placeholder="Missions, réalisations, technologies…"
              value={form.description}
              onChange={(event) =>
                updateField("description", event.target.value)
              }
              error={fieldErrors.description}
            />

            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={saving}>
                {saving
                  ? "Enregistrement…"
                  : editingId
                    ? "Mettre à jour l'expérience"
                    : "Ajouter l'expérience"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={closeForm}
                disabled={saving}
              >
                Annuler
              </Button>
            </div>
          </form>
        </div>
      )}

      {experiences.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-12 text-center">
          <span className="flex size-12 items-center justify-center rounded-card border border-line bg-canvas-soft text-ink">
            <Briefcase size={20} aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-display text-base font-semibold text-ink">
            Aucune expérience renseignée
          </h3>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">
            Ajoutez vos stages, emplois ou expériences associatives avec le
            poste, l'entreprise et les dates.
          </p>
          <Button variant="secondary" className="mt-5" onClick={openCreate}>
            <Plus size={15} aria-hidden="true" />
            Ajouter une expérience
          </Button>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {experiences.map((experience) => (
            <li key={experience.id} className="px-6 py-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-ink">{experience.poste}</p>
                  <p className="mt-0.5 text-sm text-body">
                    {experience.entreprise}
                  </p>
                  <p className="mt-1 text-xs font-medium text-sand-deep">
                    {formatPeriode(experience.date_debut, experience.date_fin)}
                  </p>
                  {experience.description && (
                    <p className="mt-2 max-w-2xl whitespace-pre-line text-sm leading-relaxed text-muted">
                      {experience.description}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => openEdit(experience)}
                    aria-label={`Modifier l'expérience ${experience.poste}`}
                  >
                    <Pencil size={14} aria-hidden="true" />
                    Modifier
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={deletingId === experience.id}
                    onClick={() => handleDelete(experience)}
                    aria-label={`Supprimer l'expérience ${experience.poste}`}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {saving && (
        <div className="border-t border-line px-6 py-3">
          <Spinner label="Enregistrement…" />
        </div>
      )}
    </Card>
  );
}
