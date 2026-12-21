import { ArrowRight, Building2, CalendarCheck, Users } from "lucide-react";
import { Link } from "react-router-dom";
import Alert from "../../components/ui/Alert";
import Card from "../../components/ui/Card";
import PageHeader from "../../components/ui/PageHeader";
import { useAuth } from "../../context/auth-context";

const MANAGEMENT_LINKS = [
  {
    to: "/gestion/salles",
    icon: Building2,
    title: "Mes salles",
    description: "Créer, modifier et publier vos salles (US-10).",
  },
  {
    to: "/gestion/reservations",
    icon: CalendarCheck,
    title: "Réservations",
    description: "Suivre et traiter les réservations de vos salles (US-16).",
  },
  {
    to: "/gestion/utilisateurs",
    icon: Users,
    title: "Utilisateurs",
    description: "Créer, modifier, désactiver ou supprimer les comptes.",
    staffOnly: true,
  },
];

export default function EspaceGestionPage() {
  const { user, isStaff } = useAuth();
  const liens = MANAGEMENT_LINKS.filter((item) => !item.staffOnly || isStaff);

  return (
    <div>
      <PageHeader
        eyebrow="Espace réservé aux gestionnaires"
        title={`Bonjour ${user?.prenom ?? user?.email}`}
        description="Votre tableau de bord : vos salles, vos réservations et vos tarifs, au même endroit."
        actions={
          <span className="inline-flex h-11 items-center rounded-full border border-line bg-surface px-4 text-sm font-medium text-ink">
            Rôle gestionnaire
          </span>
        }
      />

      <div className="grid gap-5 md:grid-cols-2">
        {liens.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.to} to={item.to} className="group block">
              <Card interactive className="h-full">
                <div className="flex items-start justify-between">
                  <span className="flex size-11 items-center justify-center rounded-card border border-line bg-canvas-soft text-ink">
                    <Icon size={19} aria-hidden="true" />
                  </span>
                  <ArrowRight
                    size={17}
                    className="text-subtle transition group-hover:translate-x-1 group-hover:text-ink"
                    aria-hidden="true"
                  />
                </div>
                <h2 className="mt-4 font-display text-base font-semibold text-ink">
                  {item.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  {item.description}
                </p>
              </Card>
            </Link>
          );
        })}
      </div>

      <Alert variant="success" className="mt-6">
        Cet espace est réservé aux comptes <strong>GESTIONNAIRE</strong> : un
        étudiant qui tente d'y accéder reçoit une page 403 explicite.
      </Alert>
    </div>
  );
}
