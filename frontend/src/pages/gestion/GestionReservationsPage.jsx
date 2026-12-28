import {
  Building2,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchReservations,
  fetchTableauBordReservations,
} from "../../api/reservations";
import { listMesSalles } from "../../api/salles";
import ReservationFilters from "../../components/reservations/ReservationFilters";
import ReservationTable from "../../components/reservations/ReservationTable";
import {
  formatMontant,
  normaliserRecherche,
} from "../../components/reservations/reservationUtils";
import Badge from "../../components/ui/Badge";
import Button, { ButtonLink } from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import ErrorBanner from "../../components/ui/ErrorBanner";
import PageHeader from "../../components/ui/PageHeader";
import Spinner from "../../components/ui/Spinner";
import StatCard from "../../components/ui/StatCard";

const FILTRES_INITIAUX = {
  recherche: "",
  statut: "",
  salle: "",
};

function pluriel(nombre, singulier, plurielForme) {
  return `${nombre} ${nombre > 1 ? plurielForme : singulier}`;
}

export default function GestionReservationsPage() {
  const [reservations, setReservations] = useState([]);
  const [stats, setStats] = useState(null);
  const [salles, setSalles] = useState([]);
  const [filters, setFilters] = useState(FILTRES_INITIAUX);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function charger() {
      try {
        const [reservationsData, statsData, sallesData] = await Promise.all([
          fetchReservations({}, { signal: controller.signal }),
          fetchTableauBordReservations({ signal: controller.signal }),
          listMesSalles({ signal: controller.signal }),
        ]);
        if (!active) return;
        setReservations(
          Array.isArray(reservationsData)
            ? reservationsData
            : (reservationsData?.results ?? [])
        );
        setStats(statsData);
        setSalles(sallesData);
        setError(null);
      } catch (requestError) {
        if (active && requestError?.code !== "ERR_CANCELED") {
          setError(requestError);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    charger();

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey]);

  function recharger() {
    setLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  }

  const filtresActifs =
    filters.recherche.trim() !== "" ||
    filters.statut !== "" ||
    filters.salle !== "";

  const reservationsFiltrees = useMemo(() => {
    const terme = normaliserRecherche(filters.recherche.trim());
    return reservations.filter((reservation) => {
      if (filters.statut && reservation.statut !== filters.statut) {
        return false;
      }
      if (filters.salle && reservation.salle?.id !== filters.salle) {
        return false;
      }
      if (!terme) return true;
      return [
        reservation.salle?.nom,
        reservation.salle?.ville,
        reservation.etudiant_email,
        reservation.id,
      ].some((valeur) => normaliserRecherche(valeur).includes(terme));
    });
  }, [filters, reservations]);

  function reinitialiserFiltres() {
    setFilters(FILTRES_INITIAUX);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Gestion"
        title="Réservations"
        description="Vue globale des réservations de vos salles : suivi des créneaux, des statuts et des revenus."
        breadcrumbs={
          <>
            <Link to="/gestion" className="hover:text-ink">
              Espace gestionnaire
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-ink">Réservations</span>
          </>
        }
        actions={
          <ButtonLink to="/gestion/salles" variant="secondary" size="sm">
            <Building2 size={15} aria-hidden="true" />
            Mes salles
          </ButtonLink>
        }
      />

      {loading ? (
        <Spinner label="Chargement des réservations…" />
      ) : error ? (
        <ErrorBanner error={error} onRetry={recharger} />
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Réservations"
              value={stats?.total ?? 0}
              hint={`${stats?.a_venir ?? 0} à venir · ${stats?.en_cours ?? 0} en cours`}
              icon={CalendarCheck}
            />
            <StatCard
              label="Revenu total"
              value={formatMontant(stats?.revenu_total)}
              hint="Hors réservations annulées"
              icon={Wallet}
            />
            <StatCard
              label="À venir"
              value={stats?.a_venir ?? 0}
              hint="Créneaux planifiés"
              icon={CalendarClock}
            />
            <StatCard
              label="Terminées"
              value={stats?.terminees ?? 0}
              hint={`${pluriel(stats?.annulees ?? 0, "annulée", "annulées")}`}
              icon={CheckCircle2}
            />
          </div>

          <ReservationFilters
            filters={filters}
            onChange={setFilters}
            onReset={reinitialiserFiltres}
            salles={salles}
            actifs={filtresActifs}
          />

          <Card padded={false} className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-4">
              <div>
                <h2 className="flex items-center gap-2 font-display text-base font-semibold text-ink">
                  <CalendarCheck size={16} aria-hidden="true" />
                  Réservations de mes salles
                </h2>
                <p className="mt-1 text-xs text-muted" aria-live="polite">
                  {reservationsFiltrees.length} sur {reservations.length}{" "}
                  {reservations.length > 1
                    ? "réservations affichées"
                    : "réservation affichée"}
                </p>
              </div>
              <Badge variant="neutral">{reservationsFiltrees.length}</Badge>
            </div>

            {reservations.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-14 text-center">
                <span className="flex size-12 items-center justify-center rounded-card border border-line bg-canvas-soft text-ink">
                  <CalendarCheck size={20} aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-base font-semibold text-ink">
                  Aucune réservation pour le moment
                </h3>
                <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">
                  Dès qu'un client réservera l'une de vos salles, la réservation
                  apparaîtra ici avec son créneau et son statut.
                </p>
                <ButtonLink
                  to="/gestion/salles"
                  variant="secondary"
                  className="mt-5"
                >
                  <Building2 size={15} aria-hidden="true" />
                  Gérer mes salles
                </ButtonLink>
              </div>
            ) : reservationsFiltrees.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-12 text-center">
                <span className="flex size-12 items-center justify-center rounded-card border border-line bg-canvas-soft text-ink">
                  <CalendarCheck size={20} aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-base font-semibold text-ink">
                  Aucune réservation ne correspond aux filtres
                </h3>
                <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">
                  Essayez un autre statut, une autre salle ou une autre
                  recherche.
                </p>
                <Button
                  variant="secondary"
                  className="mt-5"
                  onClick={reinitialiserFiltres}
                >
                  Réinitialiser les filtres
                </Button>
              </div>
            ) : (
              <ReservationTable reservations={reservationsFiltrees} />
            )}
          </Card>
        </>
      )}
    </div>
  );
}
