import {
  Briefcase,
  Building2,
  CalendarCheck,
  FileText,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchUtilisateur } from "../../api/utilisateurs";
import Badge from "../../components/ui/Badge";
import Card from "../../components/ui/Card";
import ErrorBanner from "../../components/ui/ErrorBanner";
import PageHeader from "../../components/ui/PageHeader";
import Spinner from "../../components/ui/Spinner";
import StatCard from "../../components/ui/StatCard";
import StatusBadge from "../../components/ui/StatusBadge";

const ROLE_LABELS = {
  ETUDIANT: "Étudiant",
  GESTIONNAIRE: "Gestionnaire",
  ADMIN: "Administrateur",
};

const ROLE_BADGES = {
  ETUDIANT: "sand",
  GESTIONNAIRE: "ink",
  ADMIN: "warning",
};

function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("fr-DZ", { dateStyle: "medium" }).format(
    new Date(value)
  );
}

function formatDateTime(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("fr-DZ", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatMontant(value) {
  if (value == null) return "—";
  return `${Number(value).toLocaleString("fr-DZ")} DA`;
}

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

function profileValue(value, suffix = "") {
  if (value === null || value === undefined || value === "") return "—";
  return `${value}${suffix}`;
}

export default function UtilisateurDetailPage() {
  const { id } = useParams();
  const [utilisateur, setUtilisateur] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryKey, setRetryKey] = useState(0);

  function recharger() {
    setLoading(true);
    setError(null);
    setRetryKey((current) => current + 1);
  }

  useEffect(() => {
    let cancelled = false;

    async function charger() {
      try {
        const data = await fetchUtilisateur(id);
        if (!cancelled) {
          setUtilisateur(data);
          setError(null);
        }
      } catch (requestError) {
        if (!cancelled) setError(requestError);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    charger();

    return () => {
      cancelled = true;
    };
  }, [id, retryKey]);

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title={
          utilisateur
            ? `${utilisateur.prenom} ${utilisateur.nom}`
            : "Fiche utilisateur"
        }
        description={
          utilisateur
            ? utilisateur.email
            : "Profil, activité et données liées d'un compte."
        }
        breadcrumbs={
          <>
            <Link to="/administration" className="hover:text-ink">
              Administration
            </Link>
            <span aria-hidden="true">/</span>
            <Link to="/administration/utilisateurs" className="hover:text-ink">
              Utilisateurs
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-ink">Détail</span>
          </>
        }
      />

      {loading && <Spinner label="Chargement de la fiche…" />}

      {!loading && error && <ErrorBanner error={error} onRetry={recharger} />}

      {!loading && !error && utilisateur && (
        <>
          <Card>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <span className="flex size-14 items-center justify-center rounded-full bg-sand-soft text-lg font-bold text-sand-deep">
                  {(utilisateur.prenom || utilisateur.email)
                    .charAt(0)
                    .toUpperCase()}
                </span>
                <div>
                  <h2 className="font-display text-lg font-semibold text-ink">
                    {utilisateur.prenom} {utilisateur.nom}
                  </h2>
                  <p className="flex items-center gap-1.5 text-sm text-muted">
                    <Mail size={14} aria-hidden="true" />
                    {utilisateur.email}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Inscrit le {formatDate(utilisateur.date_creation)} ·
                    Dernière connexion :{" "}
                    {formatDateTime(utilisateur.last_login)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Badge variant={ROLE_BADGES[utilisateur.role] ?? "neutral"}>
                  {ROLE_LABELS[utilisateur.role] ?? utilisateur.role}
                </Badge>
                <Badge variant={utilisateur.is_active ? "success" : "danger"}>
                  {utilisateur.is_active ? "Actif" : "Désactivé"}
                </Badge>
                {utilisateur.is_staff && <Badge variant="info">Staff</Badge>}
                {utilisateur.is_superuser && (
                  <Badge variant="warning">Superuser</Badge>
                )}
              </div>
            </div>
          </Card>

          <Card className="mt-6">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-ink">
              <UserRound size={16} aria-hidden="true" />
              Profil
            </h2>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt className="text-xs font-medium text-muted">Occupation</dt>
                <dd className="mt-0.5 text-body">
                  {profileValue(utilisateur.occupation)}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-muted">
                  <Phone size={12} aria-hidden="true" />
                  Téléphone
                </dt>
                <dd className="mt-0.5 text-body">
                  {profileValue(utilisateur.telephone)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">Âge</dt>
                <dd className="mt-0.5 text-body">
                  {profileValue(utilisateur.age, " ans")}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">Études</dt>
                <dd className="mt-0.5 text-body">
                  {profileValue(utilisateur.etudes)}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-muted">
                  <MapPin size={12} aria-hidden="true" />
                  Adresse
                </dt>
                <dd className="mt-0.5 text-body">
                  {profileValue(utilisateur.adresse)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">
                  Dernière connexion
                </dt>
                <dd className="mt-0.5 text-body">
                  {formatDateTime(utilisateur.last_login)}
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-ink">
                <Briefcase size={16} aria-hidden="true" />
                Expériences
              </h2>
              <Badge variant="neutral">
                {utilisateur.experiences?.length ?? 0}
              </Badge>
            </div>
            {!utilisateur.experiences?.length ? (
              <p className="mt-3 text-sm text-muted">
                Aucune expérience renseignée pour ce compte.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-line">
                {utilisateur.experiences.map((experience) => (
                  <li key={experience.id} className="py-3 first:pt-0 last:pb-0">
                    <p className="font-medium text-ink">{experience.poste}</p>
                    <p className="text-sm text-body">{experience.entreprise}</p>
                    <p className="mt-1 text-xs font-medium text-sand-deep">
                      {formatPeriode(
                        experience.date_debut,
                        experience.date_fin
                      )}
                    </p>
                    {experience.description && (
                      <p className="mt-1.5 max-w-2xl whitespace-pre-line text-sm leading-relaxed text-muted">
                        {experience.description}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Salles"
              value={utilisateur.statistiques.salles.total}
              hint={`${utilisateur.statistiques.salles.actives} actives · ${utilisateur.statistiques.salles.inactives} inactives`}
              icon={Building2}
            />
            <StatCard
              label="Réservations"
              value={utilisateur.statistiques.reservations.total}
              hint={`${utilisateur.statistiques.reservations.a_venir} à venir · ${utilisateur.statistiques.reservations.terminees} terminées`}
              icon={CalendarCheck}
            />
            <StatCard
              label="En cours"
              value={utilisateur.statistiques.reservations.en_cours}
              hint={`${utilisateur.statistiques.reservations.annulees} annulées`}
              icon={UserRound}
            />
            <StatCard
              label="Demandes gestionnaire"
              value={utilisateur.statistiques.demandes_gestionnaire.total}
              hint={`${utilisateur.statistiques.demandes_gestionnaire.en_attente} en attente`}
              icon={ShieldCheck}
            />
          </div>

          <Card className="mt-6">
            <h2 className="font-display text-base font-semibold text-ink">
              Registre de commerce
            </h2>
            {utilisateur.demande_gestionnaire ? (
              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                <StatusBadge status={utilisateur.demande_gestionnaire.statut} />
                <span className="text-muted">
                  Demandé le{" "}
                  {formatDateTime(
                    utilisateur.demande_gestionnaire.date_demande
                  )}
                </span>
                {utilisateur.demande_gestionnaire.registre_commerce && (
                  <a
                    href={utilisateur.demande_gestionnaire.registre_commerce}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-ink underline decoration-sand decoration-2 underline-offset-4"
                  >
                    <FileText size={14} aria-hidden="true" />
                    Consulter le document
                  </a>
                )}
                {utilisateur.demande_gestionnaire.motif_refus && (
                  <p className="w-full text-xs text-danger">
                    Motif du refus :{" "}
                    {utilisateur.demande_gestionnaire.motif_refus}
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted">
                Aucune demande de rôle gestionnaire pour ce compte.
              </p>
            )}
          </Card>

          {utilisateur.salles.length > 0 && (
            <Card padded={false} className="mt-6 overflow-hidden">
              <div className="border-b border-line px-6 py-4">
                <h2 className="font-display text-base font-semibold text-ink">
                  Salles du gestionnaire
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[42rem] text-left text-sm">
                  <thead className="bg-canvas-soft text-xs uppercase tracking-[0.12em] text-muted">
                    <tr>
                      <th className="px-6 py-3 font-semibold">Salle</th>
                      <th className="px-6 py-3 font-semibold">Capacité</th>
                      <th className="px-6 py-3 font-semibold">Tarif</th>
                      <th className="px-6 py-3 font-semibold">Ville</th>
                      <th className="px-6 py-3 font-semibold">Statut</th>
                      <th className="px-6 py-3 font-semibold">Réservations</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {utilisateur.salles.map((salle) => (
                      <tr key={salle.id}>
                        <td className="px-6 py-3.5 font-medium text-ink">
                          {salle.nom}
                        </td>
                        <td className="px-6 py-3.5 text-muted">
                          {salle.capacite} pers.
                        </td>
                        <td className="px-6 py-3.5 text-muted">
                          {formatMontant(salle.tarif_horaire)}/h
                        </td>
                        <td className="px-6 py-3.5 text-muted">
                          {salle.ville || "—"}
                        </td>
                        <td className="px-6 py-3.5">
                          <Badge
                            variant={salle.est_active ? "success" : "neutral"}
                          >
                            {salle.est_active ? "Active" : "Inactive"}
                          </Badge>
                        </td>
                        <td className="px-6 py-3.5 text-muted">
                          {salle.reservations_total} (
                          {salle.reservations_actives} actives)
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          <Card padded={false} className="mt-6 overflow-hidden">
            <div className="border-b border-line px-6 py-4">
              <h2 className="font-display text-base font-semibold text-ink">
                Réservations récentes
              </h2>
            </div>
            {utilisateur.reservations_recentes.length === 0 ? (
              <p className="px-6 py-8 text-center text-sm text-muted">
                Aucune réservation liée à ce compte.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[42rem] text-left text-sm">
                  <thead className="bg-canvas-soft text-xs uppercase tracking-[0.12em] text-muted">
                    <tr>
                      <th className="px-6 py-3 font-semibold">Salle</th>
                      <th className="px-6 py-3 font-semibold">Étudiant</th>
                      <th className="px-6 py-3 font-semibold">Créneau</th>
                      <th className="px-6 py-3 font-semibold">Statut</th>
                      <th className="px-6 py-3 font-semibold">Montant</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {utilisateur.reservations_recentes.map((reservation) => (
                      <tr key={reservation.id}>
                        <td className="px-6 py-3.5 font-medium text-ink">
                          {reservation.salle.nom}
                        </td>
                        <td className="px-6 py-3.5 text-muted">
                          {reservation.etudiant}
                        </td>
                        <td className="px-6 py-3.5 text-muted">
                          {formatDateTime(reservation.debut)} →{" "}
                          {formatDateTime(reservation.fin)}
                        </td>
                        <td className="px-6 py-3.5">
                          <StatusBadge status={reservation.statut} />
                        </td>
                        <td className="px-6 py-3.5 text-muted">
                          {formatMontant(reservation.tarif_final)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
