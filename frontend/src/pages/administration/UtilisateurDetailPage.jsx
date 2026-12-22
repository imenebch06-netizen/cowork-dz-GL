import {
  Building2,
  CalendarCheck,
  FileText,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getApiErrorMessage } from "../../api/errors";
import { fetchUtilisateur } from "../../api/utilisateurs";
import Alert from "../../components/ui/Alert";
import Badge from "../../components/ui/Badge";
import Card from "../../components/ui/Card";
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

export default function UtilisateurDetailPage() {
  const { id } = useParams();
  const [utilisateur, setUtilisateur] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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
        if (!cancelled) setError(getApiErrorMessage(requestError));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    charger();

    return () => {
      cancelled = true;
    };
  }, [id]);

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

      {!loading && error && (
        <Alert variant="error" title="Impossible de charger cet utilisateur">
          {error}
        </Alert>
      )}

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
