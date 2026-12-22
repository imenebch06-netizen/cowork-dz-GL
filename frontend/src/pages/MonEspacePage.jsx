import {
  Building2,
  CalendarCheck,
  Clock,
  FileText,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { fetchDemandes } from "../api/demandes";
import { getApiErrorMessage } from "../api/errors";
import { fetchMesReservations } from "../api/reservations";
import Alert from "../components/ui/Alert";
import Badge from "../components/ui/Badge";
import { ButtonLink } from "../components/ui/Button";
import Card from "../components/ui/Card";
import PageHeader from "../components/ui/PageHeader";
import Spinner from "../components/ui/Spinner";
import StatusBadge from "../components/ui/StatusBadge";
import { useAuth } from "../context/auth-context";

const ROLE_LABELS = {
  ETUDIANT: "Étudiant",
  GESTIONNAIRE: "Gestionnaire",
  ADMIN: "Administrateur",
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

export default function MonEspacePage() {
  const { user } = useAuth();
  const [reservations, setReservations] = useState([]);
  const [demandes, setDemandes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function charger() {
      try {
        const [reservationsData, demandesData] = await Promise.all([
          fetchMesReservations(),
          fetchDemandes(),
        ]);
        if (!cancelled) {
          setReservations(reservationsData);
          setDemandes(demandesData);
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
  }, [reloadKey]);

  function recharger() {
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  const derniereDemande = demandes.find(
    (demande) => demande.utilisateur?.id === user?.id
  );
  const estEtudiant = user?.role === "ETUDIANT";

  return (
    <div>
      <PageHeader
        eyebrow="Mon espace"
        title={`Bonjour ${user?.prenom ?? ""}`.trim()}
        description="Vos informations, vos réservations et votre demande de gestionnaire, au même endroit."
        actions={
          user?.role === "GESTIONNAIRE" ? (
            <ButtonLink to="/gestion" variant="secondary">
              <Building2 size={15} aria-hidden="true" />
              Espace gestionnaire
            </ButtonLink>
          ) : user?.role === "ADMIN" ? (
            <ButtonLink to="/administration" variant="secondary">
              <ShieldCheck size={15} aria-hidden="true" />
              Administration
            </ButtonLink>
          ) : null
        }
      />

      {loading && <Spinner label="Chargement de votre espace…" />}

      {!loading && error && (
        <Alert variant="error" title="Impossible de charger votre espace">
          {error}
          <button
            type="button"
            onClick={recharger}
            className="mt-2 block font-semibold underline underline-offset-4"
          >
            Réessayer
          </button>
        </Alert>
      )}

      {!loading && !error && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-6">
            <Card padded={false} className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-4">
                <h2 className="flex items-center gap-2 font-display text-base font-semibold text-ink">
                  <CalendarCheck size={16} aria-hidden="true" />
                  Mes réservations
                </h2>
                <Badge variant="neutral">{reservations.length}</Badge>
              </div>

              {reservations.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-12 text-center">
                  <span className="flex size-12 items-center justify-center rounded-card border border-line bg-canvas-soft text-ink">
                    <CalendarCheck size={20} aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-display text-base font-semibold text-ink">
                    Aucune réservation pour le moment
                  </h3>
                  <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">
                    Dès qu'une réservation sera créée, vous retrouverez ici son
                    créneau et son statut.
                  </p>
                  <ButtonLink to="/salles" variant="secondary" className="mt-5">
                    Découvrir les salles
                  </ButtonLink>
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {reservations.map((reservation) => (
                    <li key={reservation.id} className="px-6 py-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-medium text-ink">
                            {reservation.salle.nom}
                          </p>
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                            <Clock size={13} aria-hidden="true" />
                            {formatDateTime(reservation.debut)} →{" "}
                            {formatDateTime(reservation.fin)}
                          </p>
                        </div>
                        <div className="text-right">
                          <StatusBadge status={reservation.statut} />
                          <p className="mt-1.5 text-sm font-semibold text-ink">
                            {formatMontant(reservation.tarif_final)}
                          </p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            {estEtudiant && (
              <Card>
                <h2 className="flex items-center gap-2 font-display text-base font-semibold text-ink">
                  <ShieldCheck size={16} aria-hidden="true" />
                  Devenir gestionnaire
                </h2>

                {derniereDemande ? (
                  <div className="mt-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <StatusBadge status={derniereDemande.statut} />
                      <span className="text-sm text-muted">
                        Demandé le {formatDate(derniereDemande.date_demande)}
                      </span>
                    </div>
                    {derniereDemande.motif_refus && (
                      <p className="mt-2 text-sm text-danger">
                        Motif du refus : {derniereDemande.motif_refus}
                      </p>
                    )}
                    {derniereDemande.statut === "EN_ATTENTE" && (
                      <p className="mt-2 text-sm text-muted">
                        Votre registre de commerce est en cours d'examen par un
                        administrateur.
                      </p>
                    )}
                    {derniereDemande.statut === "REFUSEE" && (
                      <ButtonLink
                        to="/devenir-gestionnaire"
                        variant="secondary"
                        className="mt-4"
                      >
                        Déposer une nouvelle demande
                      </ButtonLink>
                    )}
                  </div>
                ) : (
                  <>
                    <p className="mt-2 text-sm leading-relaxed text-muted">
                      Publiez vos salles sur DZ-Cowork : déposez votre registre
                      de commerce, un administrateur validera votre compte.
                    </p>
                    <ButtonLink to="/devenir-gestionnaire" className="mt-4">
                      Faire une demande
                    </ButtonLink>
                  </>
                )}
              </Card>
            )}
          </div>

          <aside className="space-y-6">
            <Card>
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-ink">
                <UserRound size={16} aria-hidden="true" />
                Mon profil
              </h2>
              <div className="mt-4 flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-full bg-sand-soft text-sm font-bold text-sand-deep">
                  {(user?.prenom || user?.email || "?").charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">
                    {user?.prenom} {user?.nom}
                  </p>
                  <p className="truncate text-xs text-muted">{user?.email}</p>
                </div>
              </div>
              <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Rôle</dt>
                  <dd>
                    <Badge
                      variant={
                        user?.role === "ADMIN"
                          ? "warning"
                          : user?.role === "GESTIONNAIRE"
                            ? "ink"
                            : "sand"
                      }
                    >
                      {ROLE_LABELS[user?.role] ?? user?.role}
                    </Badge>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Compte</dt>
                  <dd>
                    <Badge variant={user?.is_active ? "success" : "danger"}>
                      {user?.is_active ? "Actif" : "Désactivé"}
                    </Badge>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Membre depuis</dt>
                  <dd className="font-medium text-body">
                    {formatDate(user?.date_creation)}
                  </dd>
                </div>
              </dl>
            </Card>

            {derniereDemande?.registre_commerce && (
              <Card>
                <h2 className="flex items-center gap-2 font-display text-base font-semibold text-ink">
                  <FileText size={16} aria-hidden="true" />
                  Mon registre
                </h2>
                <a
                  href={derniereDemande.registre_commerce}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ink underline decoration-sand decoration-2 underline-offset-4"
                >
                  Consulter le document envoyé
                </a>
              </Card>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
