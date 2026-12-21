import { ArrowLeft, CalendarCheck } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import PageHeader from "../../components/ui/PageHeader";

export default function GestionReservationsPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Gestion"
        title="Réservations de mes salles"
        description="Statuts, créneaux et demandes en attente — tableau de bord global (US-16)."
        breadcrumbs={
          <>
            <Link to="/gestion" className="hover:text-ink">
              Espace gestionnaire
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-ink">Réservations</span>
          </>
        }
      />

      <Card className="flex flex-col items-center px-6 py-12 text-center">
        <span className="flex size-12 items-center justify-center rounded-card border border-line bg-canvas-soft text-ink">
          <CalendarCheck size={20} aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-display text-base font-semibold text-ink">
          Aucune réservation à afficher
        </h2>
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">
          Le tableau de bord des réservations arrive avec l'US-16. Chaque
          réservation s'affichera via le composant partagé{" "}
          <code className="rounded bg-canvas-soft px-1.5 py-0.5 text-xs">
            BookingSummaryCard
          </code>{" "}
          et son{" "}
          <code className="rounded bg-canvas-soft px-1.5 py-0.5 text-xs">
            StatusBadge
          </code>
          .
        </p>

        <Link to="/gestion" className="mt-6">
          <Button variant="secondary">
            <ArrowLeft size={15} aria-hidden="true" />
            Retour à l'espace gestionnaire
          </Button>
        </Link>
      </Card>
    </div>
  );
}
