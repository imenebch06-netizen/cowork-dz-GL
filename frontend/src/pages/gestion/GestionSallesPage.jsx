import { ArrowLeft, Building2, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import PageHeader from "../../components/ui/PageHeader";

export default function GestionSallesPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Gestion"
        title="Mes salles"
        description="Créez, modifiez et publiez vos salles — capacité, équipements, tarifs (US-10)."
        breadcrumbs={
          <>
            <Link to="/gestion" className="hover:text-ink">
              Espace gestionnaire
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-ink">Salles</span>
          </>
        }
        actions={
          <Button disabled>
            <Plus size={15} aria-hidden="true" />
            Nouvelle salle
          </Button>
        }
      />

      <Card className="flex flex-col items-center px-6 py-12 text-center">
        <span className="flex size-12 items-center justify-center rounded-card border border-line bg-canvas-soft text-ink">
          <Building2 size={20} aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-display text-base font-semibold text-ink">
          Aucune salle pour le moment
        </h2>
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">
          L'interface de création et de modification des salles arrive avec
          l'US-10. Elle s'appuiera sur le composant partagé{" "}
          <code className="rounded bg-canvas-soft px-1.5 py-0.5 text-xs">
            RoomCard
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
