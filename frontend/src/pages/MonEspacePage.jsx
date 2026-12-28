import {
  Briefcase,
  Building2,
  CalendarCheck,
  Clock,
  FileText,
  MapPin,
  Pencil,
  Phone,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { fetchDemandes } from "../api/demandes";
import { getApiErrorMessage } from "../api/errors";
import { fetchExperiences } from "../api/experiences";
import { annulerReservation, fetchMesReservations } from "../api/reservations";
import ExperienceManager from "../components/profile/ExperienceManager";
import ProfileForm from "../components/profile/ProfileForm";
import Alert from "../components/ui/Alert";
import Badge from "../components/ui/Badge";
import Button, { ButtonLink } from "../components/ui/Button";
import Card from "../components/ui/Card";
import ConfirmModal from "../components/ui/ConfirmModal";
import PageHeader from "../components/ui/PageHeader";
import Spinner from "../components/ui/Spinner";
import StatCard from "../components/ui/StatCard";
import StatusBadge from "../components/ui/StatusBadge";
import { useToast } from "../components/ui/toast-context";
import { useAuth } from "../context/auth-context";

const ROLE_LABELS = {
  ETUDIANT: "Étudiant",
  GESTIONNAIRE: "Gestionnaire",
  ADMIN: "Administrateur",
};

// L'API renvoie des dates UTC ; on affiche systématiquement l'heure d'Algérie
// (UTC+1) pour éviter un décalage de jour selon le fuseau du navigateur.
function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("fr-DZ", {
    dateStyle: "medium",
    timeZone: "Africa/Algiers",
  }).format(new Date(value));
}

function formatDateTime(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("fr-DZ", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Algiers",
  }).format(new Date(value));
}

function formatMontant(value) {
  if (value == null) return "—";
  return `${Number(value).toLocaleString("fr-DZ")} DA`;
}

function profileValue(value, suffix = "") {
  if (value === null || value === undefined || value === "") return "—";
  return `${value}${suffix}`;
}

export default function MonEspacePage() {
  const { user, updateUser } = useAuth();
  const { show } = useToast();
  const [reservations, setReservations] = useState([]);
  const [demandes, setDemandes] = useState([]);
  const [experiences, setExperiences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [editingProfile, setEditingProfile] = useState(false);

  const [reservationAAnnuler, setReservationAAnnuler] = useState(null);
  const [annulationEnCours, setAnnulationEnCours] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function charger() {
      try {
        const [reservationsData, demandesData, experiencesData] =
          await Promise.all([
            fetchMesReservations(),
            fetchDemandes(),
            fetchExperiences(),
          ]);
        if (!cancelled) {
          setReservations(reservationsData);
          setDemandes(demandesData);
          setExperiences(experiencesData);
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

  async function confirmerAnnulation() {
    if (!reservationAAnnuler) return;

    setAnnulationEnCours(true);
    try {
      const miseAJour = await annulerReservation(reservationAAnnuler.id);
      setReservations((courantes) =>
        courantes.map((item) => (item.id === miseAJour.id ? miseAJour : item))
      );
      setReservationAAnnuler(null);
      show("Réservation annulée.", "success");
    } catch (requestError) {
      show(getApiErrorMessage(requestError), "error");
    } finally {
      setAnnulationEnCours(false);
    }
  }

  function handleProfileSaved(updated) {
    updateUser(updated);
    setEditingProfile(false);
    show("Profil mis à jour.", "success");
  }

  const derniereDemande = demandes.find(
    (demande) => demande.utilisateur?.id === user?.id
  );
  const estEtudiant = user?.role === "ETUDIANT";
  const reservationsAVenir = reservations.filter(
    (reservation) => reservation.statut === "A_VENIR"
  ).length;
  const reservationsEnCours = reservations.filter(
    (reservation) => reservation.statut === "EN_COURS"
  ).length;
  const profilRenseigne = Boolean(
    user?.occupation ||
    user?.adresse ||
    user?.telephone ||
    user?.age ||
    user?.etudes
  );

  const actionsHeader = (
    <div className="flex flex-wrap gap-2">
      {!editingProfile && !loading && !error && (
        <Button variant="secondary" onClick={() => setEditingProfile(true)}>
          <Pencil size={15} aria-hidden="true" />
          Modifier mon profil
        </Button>
      )}
      {user?.role === "GESTIONNAIRE" ? (
        <ButtonLink to="/gestion" variant="secondary">
          <Building2 size={15} aria-hidden="true" />
          Espace gestionnaire
        </ButtonLink>
      ) : user?.role === "ADMIN" ? (
        <ButtonLink to="/administration" variant="secondary">
          <ShieldCheck size={15} aria-hidden="true" />
          Administration
        </ButtonLink>
      ) : null}
    </div>
  );

  return (
    <div>
      <PageHeader
        eyebrow="Mon espace"
        title={`Bonjour ${user?.prenom ?? ""}`.trim()}
        description="Vos informations, vos expériences, vos réservations et votre demande de gestionnaire, au même endroit."
        actions={actionsHeader}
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
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Réservations"
              value={reservations.length}
              hint={`${reservationsAVenir} à venir · ${reservationsEnCours} en cours`}
              icon={CalendarCheck}
            />
            <StatCard
              label="Expériences"
              value={experiences.length}
              hint="Poste, entreprise et dates"
              icon={Briefcase}
            />
            <StatCard
              label="Compte"
              value={user?.is_active ? "Actif" : "Désactivé"}
              hint={ROLE_LABELS[user?.role] ?? user?.role ?? "—"}
              icon={ShieldCheck}
            />
          </div>

          {editingProfile && (
            <div className="mb-6">
              <ProfileForm
                user={user}
                onSaved={handleProfileSaved}
                onCancel={() => setEditingProfile(false)}
              />
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="space-y-6">
              <Card padded={false} className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-4">
                  <div>
                    <h2 className="flex items-center gap-2 font-display text-base font-semibold text-ink">
                      <CalendarCheck size={16} aria-hidden="true" />
                      Mes réservations
                    </h2>
                    <p className="mt-1 text-xs text-muted">
                      Vos créneaux réservés et leur statut en temps réel.
                    </p>
                  </div>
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
                      Dès qu'une réservation sera créée, vous retrouverez ici
                      son créneau et son statut.
                    </p>
                    <ButtonLink
                      to="/salles"
                      variant="secondary"
                      className="mt-5"
                    >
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
                          <div className="flex flex-col items-end gap-2 text-right">
                            <StatusBadge status={reservation.statut} />
                            <p className="text-sm font-semibold text-ink">
                              {formatMontant(reservation.tarif_final)}
                            </p>
                            {reservation.statut === "A_VENIR" &&
                              new Date(reservation.debut) > new Date() && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 px-3 text-xs"
                                  onClick={() =>
                                    setReservationAAnnuler(reservation)
                                  }
                                >
                                  Annuler
                                </Button>
                              )}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <ExperienceManager
                experiences={experiences}
                onChange={setExperiences}
              />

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
                          Votre registre de commerce est en cours d'examen par
                          un administrateur.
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
                        Publiez vos salles sur DZ-Cowork : déposez votre
                        registre de commerce, un administrateur validera votre
                        compte.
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
                <div className="flex items-start justify-between gap-3">
                  <h2 className="flex items-center gap-2 font-display text-base font-semibold text-ink">
                    <UserRound size={16} aria-hidden="true" />
                    Mon profil
                  </h2>
                  {!editingProfile && (
                    <button
                      type="button"
                      onClick={() => setEditingProfile(true)}
                      className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-xs font-medium text-muted transition hover:border-line-strong hover:text-ink"
                    >
                      <Pencil size={12} aria-hidden="true" />
                      Modifier
                    </button>
                  )}
                </div>

                <div className="mt-4 flex items-center gap-3">
                  <span className="flex size-11 items-center justify-center rounded-full bg-sand-soft text-sm font-bold text-sand-deep">
                    {(user?.prenom || user?.email || "?")
                      .charAt(0)
                      .toUpperCase()}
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

                <div className="mt-4 space-y-3 border-t border-line pt-4">
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
                      <Phone size={12} aria-hidden="true" />
                      Téléphone
                    </p>
                    <p className="mt-0.5 text-sm text-body">
                      {profileValue(user?.telephone)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted">Occupation</p>
                    <p className="mt-0.5 text-sm text-body">
                      {profileValue(user?.occupation)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted">Âge</p>
                    <p className="mt-0.5 text-sm text-body">
                      {profileValue(user?.age, " ans")}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted">Études</p>
                    <p className="mt-0.5 text-sm text-body">
                      {profileValue(user?.etudes)}
                    </p>
                  </div>
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
                      <MapPin size={12} aria-hidden="true" />
                      Adresse
                    </p>
                    <p className="mt-0.5 text-sm text-body">
                      {profileValue(user?.adresse)}
                    </p>
                  </div>
                </div>

                {!profilRenseigne && !editingProfile && (
                  <p className="mt-4 rounded-control border border-dashed border-line bg-canvas-soft px-3 py-2.5 text-xs leading-relaxed text-muted">
                    Votre profil est incomplet. Ajoutez vos informations
                    personnelles pour le compléter.
                  </p>
                )}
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
        </>
      )}

      <ConfirmModal
        open={Boolean(reservationAAnnuler)}
        title="Annuler cette réservation ?"
        description={
          reservationAAnnuler ? (
            <>
              <p>
                La réservation de{" "}
                <strong className="font-semibold text-ink">
                  {reservationAAnnuler.salle?.nom}
                </strong>{" "}
                du {formatDateTime(reservationAAnnuler.debut)} au{" "}
                {formatDateTime(reservationAAnnuler.fin)} sera annulée.
              </p>
              <p className="mt-2">
                Le créneau sera libéré et cette action est définitive.
              </p>
            </>
          ) : null
        }
        confirmLabel="Oui, annuler"
        loading={annulationEnCours}
        onConfirm={confirmerAnnulation}
        onClose={() => setReservationAAnnuler(null)}
      />
    </div>
  );
}
