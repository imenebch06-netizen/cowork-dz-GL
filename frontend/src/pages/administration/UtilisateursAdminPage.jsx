import {
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getApiErrorMessage, getFieldErrors } from "../../api/errors";
import {
  createUtilisateur,
  deleteUtilisateur,
  fetchUtilisateurs,
  updateUtilisateur,
} from "../../api/utilisateurs";
import Alert from "../../components/ui/Alert";
import Badge from "../../components/ui/Badge";
import Button, { ButtonLink } from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import PageHeader from "../../components/ui/PageHeader";
import Select from "../../components/ui/Select";
import Spinner from "../../components/ui/Spinner";
import { useToast } from "../../components/ui/toast-context";
import { useAuth } from "../../context/auth-context";

const ROLES = [
  { value: "ETUDIANT", label: "Étudiant" },
  { value: "GESTIONNAIRE", label: "Gestionnaire" },
  { value: "ADMIN", label: "Administrateur" },
];

const ROLE_BADGES = {
  ETUDIANT: "sand",
  GESTIONNAIRE: "ink",
  ADMIN: "warning",
};

const EMPTY_FORM = {
  email: "",
  nom: "",
  prenom: "",
  role: "ETUDIANT",
  is_active: true,
  password: "",
};

function roleLabel(role) {
  return ROLES.find((item) => item.value === role)?.label ?? role;
}

function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("fr-DZ", { dateStyle: "medium" }).format(
    new Date(value)
  );
}

export default function UtilisateursAdminPage() {
  const { show } = useToast();
  const { user: currentUser } = useAuth();

  const [utilisateurs, setUtilisateurs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function charger() {
      const params = {};
      if (query.trim()) params.search = query.trim();
      if (roleFilter) params.role = roleFilter;

      try {
        const data = await fetchUtilisateurs(params);
        if (!cancelled) {
          setUtilisateurs(data);
          setLoadError(null);
        }
      } catch (error) {
        if (!cancelled) setLoadError(getApiErrorMessage(error));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    charger();

    return () => {
      cancelled = true;
    };
  }, [query, roleFilter, reloadKey]);

  function recharger() {
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  function updateField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(utilisateur) {
    setEditing(utilisateur);
    setForm({
      email: utilisateur.email,
      nom: utilisateur.nom,
      prenom: utilisateur.prenom,
      role: utilisateur.role,
      is_active: utilisateur.is_active,
      password: "",
    });
    setFieldErrors({});
    setFormError(null);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setFormError(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (!editing && !form.password) {
      setFieldErrors({
        password: "Le mot de passe est obligatoire à la création.",
      });
      return;
    }

    const payload = {
      email: form.email.trim(),
      nom: form.nom.trim(),
      prenom: form.prenom.trim(),
      role: form.role,
      is_active: form.is_active,
    };
    if (form.password) payload.password = form.password;

    setSaving(true);
    try {
      if (editing) {
        const updated = await updateUtilisateur(editing.id, payload);
        show(`Compte de ${updated.email} mis à jour.`, "success");
      } else {
        const created = await createUtilisateur(payload);
        show(`Compte de ${created.email} créé.`, "success");
      }
      closeForm();
      recharger();
    } catch (error) {
      setFieldErrors(getFieldErrors(error));
      setFormError(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(utilisateur) {
    setDeleting(true);
    try {
      await deleteUtilisateur(utilisateur.id);
      show(`Compte de ${utilisateur.email} supprimé.`, "success");
      setDeleteTarget(null);
      recharger();
    } catch (error) {
      show(getApiErrorMessage(error), "error");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Utilisateurs"
        description="Créez, modifiez, désactivez ou supprimez les comptes de la plateforme. Cet écran est réservé au personnel d'administration."
        breadcrumbs={
          <>
            <Link to="/administration" className="hover:text-ink">
              Administration
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-ink">Utilisateurs</span>
          </>
        }
        actions={
          <Button onClick={formOpen ? closeForm : openCreate}>
            {formOpen ? (
              <>
                <X size={15} aria-hidden="true" />
                Fermer
              </>
            ) : (
              <>
                <Plus size={15} aria-hidden="true" />
                Nouvel utilisateur
              </>
            )}
          </Button>
        }
      />

      {formOpen && (
        <Card className="mb-6">
          <h2 className="font-display text-base font-semibold text-ink">
            {editing ? `Modifier ${editing.email}` : "Nouveau compte"}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {editing
              ? "Laissez le mot de passe vide pour le conserver."
              : "Le mot de passe est haché en Argon2 côté serveur."}
          </p>

          {formError && (
            <Alert variant="error" className="mt-4">
              {formError}
            </Alert>
          )}

          <form
            onSubmit={handleSubmit}
            autoComplete="off"
            className="mt-5 space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Prénom"
                autoComplete="given-name"
                required
                value={form.prenom}
                onChange={(event) => updateField("prenom", event.target.value)}
                error={fieldErrors.prenom}
              />
              <Input
                label="Nom"
                autoComplete="family-name"
                required
                value={form.nom}
                onChange={(event) => updateField("nom", event.target.value)}
                error={fieldErrors.nom}
              />
            </div>

            <Input
              label="Adresse e-mail"
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={(event) => updateField("email", event.target.value)}
              error={fieldErrors.email}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Rôle"
                value={form.role}
                onChange={(event) => updateField("role", event.target.value)}
                error={fieldErrors.role}
              >
                {ROLES.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </Select>

              <Input
                label={editing ? "Nouveau mot de passe" : "Mot de passe"}
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={(event) =>
                  updateField("password", event.target.value)
                }
                error={fieldErrors.password}
                hint={
                  editing
                    ? "Laisser vide pour conserver le mot de passe actuel."
                    : "Minimum 8 caractères, pas uniquement numérique."
                }
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm text-body">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(event) =>
                  updateField("is_active", event.target.checked)
                }
                className="size-4 rounded border-line accent-ink"
              />
              Compte actif (autorisé à se connecter)
            </label>

            <div className="flex flex-wrap gap-2 pt-1">
              <Button type="submit" disabled={saving}>
                {saving
                  ? "Enregistrement…"
                  : editing
                    ? "Enregistrer les modifications"
                    : "Créer le compte"}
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
        </Card>
      )}

      <Card className="mb-6">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setQuery(search);
          }}
          className="flex flex-wrap items-end gap-3"
        >
          <Input
            label="Rechercher"
            placeholder="E-mail, nom ou prénom"
            autoComplete="off"
            icon={Search}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="min-w-56 flex-1"
          />
          <Select
            label="Rôle"
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
            className="w-full sm:w-48"
          >
            <option value="">Tous les rôles</option>
            {ROLES.map((role) => (
              <option key={role.value} value={role.value}>
                {role.label}
              </option>
            ))}
          </Select>
          <Button type="submit" variant="secondary">
            Filtrer
          </Button>
          {(query || roleFilter) && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setSearch("");
                setQuery("");
                setRoleFilter("");
              }}
            >
              Réinitialiser
            </Button>
          )}
        </form>
      </Card>

      {loading && <Spinner label="Chargement des utilisateurs…" />}

      {!loading && loadError && (
        <Alert variant="error" title="Impossible de charger les utilisateurs">
          {loadError}
          <button
            type="button"
            onClick={recharger}
            className="mt-2 block font-semibold underline underline-offset-4"
          >
            Réessayer
          </button>
        </Alert>
      )}

      {!loading && !loadError && utilisateurs.length === 0 && (
        <Card className="flex flex-col items-center px-6 py-12 text-center">
          <span className="flex size-12 items-center justify-center rounded-card border border-line bg-canvas-soft text-ink">
            <Users size={20} aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-base font-semibold text-ink">
            Aucun utilisateur trouvé
          </h2>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">
            Ajustez les filtres ou créez un premier compte.
          </p>
        </Card>
      )}

      {!loading && !loadError && utilisateurs.length > 0 && (
        <Card padded={false} className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] text-left text-sm">
              <thead className="border-b border-line bg-canvas-soft text-xs uppercase tracking-[0.12em] text-muted">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Utilisateur</th>
                  <th className="px-5 py-3.5 font-semibold">Rôle</th>
                  <th className="px-5 py-3.5 font-semibold">Statut</th>
                  <th className="px-5 py-3.5 font-semibold">Créé le</th>
                  <th className="px-5 py-3.5 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {utilisateurs.map((utilisateur) => {
                  const initial = (utilisateur.prenom || utilisateur.email)
                    .charAt(0)
                    .toUpperCase();
                  const isSelf = utilisateur.id === currentUser?.id;
                  const isDeleting = deleteTarget?.id === utilisateur.id;

                  return (
                    <tr key={utilisateur.id} className="align-middle">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sand-soft text-xs font-bold text-sand-deep">
                            {initial}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink">
                              {utilisateur.prenom} {utilisateur.nom}
                              {isSelf && (
                                <span className="ml-2 text-xs font-normal text-muted">
                                  (vous)
                                </span>
                              )}
                            </p>
                            <p className="truncate text-xs text-muted">
                              {utilisateur.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <Badge
                          variant={ROLE_BADGES[utilisateur.role] ?? "neutral"}
                        >
                          {roleLabel(utilisateur.role)}
                        </Badge>
                        {utilisateur.is_staff && (
                          <Badge variant="info" className="ml-1.5">
                            Staff
                          </Badge>
                        )}
                        {utilisateur.is_superuser && (
                          <Badge variant="warning" className="ml-1.5">
                            Superuser
                          </Badge>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <Badge
                          variant={utilisateur.is_active ? "success" : "danger"}
                        >
                          {utilisateur.is_active ? "Actif" : "Désactivé"}
                        </Badge>
                      </td>
                      <td className="px-5 py-4 text-muted">
                        {formatDate(utilisateur.date_creation)}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          {isDeleting ? (
                            <>
                              <Button
                                size="sm"
                                variant="danger"
                                disabled={deleting}
                                onClick={() => handleDelete(utilisateur)}
                              >
                                {deleting ? "Suppression…" : "Confirmer"}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={deleting}
                                onClick={() => setDeleteTarget(null)}
                              >
                                Annuler
                              </Button>
                            </>
                          ) : (
                            <>
                              <ButtonLink
                                to={`/administration/utilisateurs/${utilisateur.id}`}
                                size="sm"
                                variant="ghost"
                                aria-label={`Voir ${utilisateur.email}`}
                              >
                                <Eye size={14} aria-hidden="true" />
                              </ButtonLink>
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => openEdit(utilisateur)}
                                aria-label={`Modifier ${utilisateur.email}`}
                              >
                                <Pencil size={14} aria-hidden="true" />
                                Modifier
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={isSelf}
                                title={
                                  isSelf
                                    ? "Vous ne pouvez pas supprimer votre propre compte."
                                    : undefined
                                }
                                onClick={() => setDeleteTarget(utilisateur)}
                                aria-label={`Supprimer ${utilisateur.email}`}
                              >
                                <Trash2 size={14} aria-hidden="true" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <p className="mt-4 flex items-center gap-2 text-xs text-muted">
        <UserRound size={13} aria-hidden="true" />
        Seul un administrateur peut accéder à cette page.
      </p>
    </div>
  );
}
