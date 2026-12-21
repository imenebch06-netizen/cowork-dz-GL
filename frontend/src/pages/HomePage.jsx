import {
  ArrowRight,
  Building2,
  CalendarCheck,
  Clock3,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import Badge from "../components/ui/Badge";
import { ButtonLink } from "../components/ui/Button";
import Card from "../components/ui/Card";
import PageHeader from "../components/ui/PageHeader";
import { useAuth } from "../context/auth-context";

const FEATURES = [
  {
    icon: Search,
    title: "Catalogue & recherche",
    description:
      "Filtrez les salles par capacité, équipements et créneau disponible (US-07, US-08).",
    available: false,
  },
  {
    icon: CalendarCheck,
    title: "Réservation instantanée",
    description:
      "Choisissez un créneau, confirmez, et retrouvez tout dans « mes réservations » (US-14, US-15).",
    available: false,
  },
  {
    icon: ShieldCheck,
    title: "Espace gestionnaire",
    description:
      "Publiez vos salles, suivez les réservations et gérez vos tarifs (US-02, US-10, US-16).",
    available: true,
    to: "/gestion",
    roles: "GESTIONNAIRE",
  },
];

const STEPS = [
  {
    icon: Search,
    title: "Trouvez",
    description: "Une salle qui correspond à vos critères et à votre horaire.",
  },
  {
    icon: Clock3,
    title: "Réservez",
    description: "Un créneau confirmé en quelques secondes, sans appel.",
  },
  {
    icon: Building2,
    title: "Étudiez",
    description:
      "Arrivez, branchez-vous, travaillez — le reste, on s'en charge.",
  },
];

export default function HomePage() {
  const { isAuthenticated, isGestionnaire, user } = useAuth();

  return (
    <div className="space-y-16">
      {/* Hero */}
      <section className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <Badge variant="sand" className="uppercase tracking-[0.14em]">
            Salles d'étude & de travail · Algérie
          </Badge>

          <h1 className="mt-6 text-[2.25rem] font-bold leading-[1.08] tracking-tight text-ink sm:text-[3rem]">
            Réservez votre salle
            <br />
            d'étude en{" "}
            <span className="relative inline-block">
              quelques secondes
              <span
                className="absolute inset-x-0 -bottom-1 h-2 bg-sand-soft"
                aria-hidden="true"
              />
            </span>
            .
          </h1>

          <p className="mt-5 max-w-lg text-[0.9375rem] leading-relaxed text-muted sm:text-base">
            DZ‑Cowork réunit étudiants et gestionnaires sur une même plateforme
            : disponibilités en temps réel, réservation instantanée et suivi
            simplifié des demandes.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            {isAuthenticated ? (
              <>
                <ButtonLink to={isGestionnaire ? "/gestion" : "/"} size="lg">
                  {isGestionnaire
                    ? "Ouvrir mon espace"
                    : `Bonjour ${user?.prenom ?? ""}`}
                  <ArrowRight size={16} aria-hidden="true" />
                </ButtonLink>
                {!isGestionnaire && (
                  <ButtonLink to="/register" variant="secondary" size="lg">
                    Découvrir l'espace gestionnaire
                  </ButtonLink>
                )}
              </>
            ) : (
              <>
                <ButtonLink to="/register" size="lg">
                  Créer un compte
                  <ArrowRight size={16} aria-hidden="true" />
                </ButtonLink>
                <ButtonLink to="/login" variant="secondary" size="lg">
                  Se connecter
                </ButtonLink>
              </>
            )}
          </div>
        </div>

        {/* Bloc visuel */}
        <div className="relative">
          <div className="relative overflow-hidden rounded-panel border border-line bg-sand-soft p-8">
            <span
              className="absolute -right-10 -top-10 size-40 rounded-full bg-sand/25"
              aria-hidden="true"
            />
            <span
              className="absolute -bottom-16 -left-8 size-44 rounded-full bg-white/50"
              aria-hidden="true"
            />
            <div className="relative">
              <div className="flex size-14 items-center justify-center rounded-card bg-ink text-white">
                <Building2 size={24} aria-hidden="true" />
              </div>
              <p className="mt-6 font-display text-lg font-semibold leading-snug text-ink">
                Des salles calmes, équipées et disponibles près de vous.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-ink/70">
                <li className="flex items-center gap-2.5">
                  <span className="size-1.5 rounded-full bg-sand-deep" />
                  Wi‑Fi, tableaux et prises électriques
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="size-1.5 rounded-full bg-sand-deep" />
                  Créneaux de 1 h à la journée
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="size-1.5 rounded-full bg-sand-deep" />
                  Tarif étudiant transparent
                </li>
              </ul>
            </div>
          </div>

          <div className="absolute -bottom-5 left-6 rounded-card border border-line bg-surface px-4 py-3 shadow-raised">
            <p className="text-[0.6875rem] uppercase tracking-[0.14em] text-subtle">
              Prochaine disponibilité
            </p>
            <p className="mt-0.5 flex items-center gap-2 text-sm font-semibold text-ink">
              <Clock3 size={14} className="text-sand-deep" aria-hidden="true" />
              Aujourd'hui · 14:00 – 16:00
            </p>
          </div>
        </div>
      </section>

      {/* Fonctionnalités */}
      <section>
        <PageHeader
          eyebrow="La plateforme"
          title="Tout ce qu'il faut pour étudier au calme"
          description="Un parcours simple pour les étudiants, des outils concrets pour les gestionnaires."
        />

        <div className="grid gap-5 md:grid-cols-3">
          {FEATURES.map((feature) => {
            const allowed =
              !feature.roles ||
              (feature.roles === "GESTIONNAIRE" && isGestionnaire);
            const open = feature.available && allowed;
            const Icon = feature.icon;

            const content = (
              <Card interactive className="h-full">
                <span className="flex size-11 items-center justify-center rounded-card border border-line bg-canvas-soft text-ink">
                  <Icon size={19} aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-base font-semibold text-ink">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {feature.description}
                </p>
                <p
                  className={`mt-5 text-sm font-semibold ${
                    open ? "text-ink" : "text-subtle"
                  }`}
                >
                  {open ? "Ouvrir →" : "Bientôt disponible"}
                </p>
              </Card>
            );

            return open ? (
              <Link key={feature.title} to={feature.to} className="block">
                {content}
              </Link>
            ) : (
              <div key={feature.title}>{content}</div>
            );
          })}
        </div>
      </section>

      {/* Étapes */}
      <section className="rounded-panel border border-line bg-surface p-7 sm:p-10">
        <div className="grid gap-8 sm:grid-cols-3">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <div key={step.title}>
                <div className="flex items-center gap-3">
                  <span className="flex size-9 items-center justify-center rounded-full bg-ink text-sm font-bold text-white">
                    {index + 1}
                  </span>
                  <Icon
                    size={17}
                    className="text-sand-deep"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="mt-4 font-display text-base font-semibold text-ink">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  {step.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
