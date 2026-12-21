import {
  ArrowRight,
  Building2,
  CalendarCheck,
  Check,
  Clock3,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import Badge from "../components/ui/Badge";
import { ButtonLink } from "../components/ui/Button";
import Card from "../components/ui/Card";
import PageHeader from "../components/ui/PageHeader";
import Photo from "../components/ui/Photo";
import { useAuth } from "../context/auth-context";

const SERVICES = [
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
    role: "GESTIONNAIRE",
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

function AvailabilityCard() {
  return (
    <div className="absolute bottom-3 left-3 rounded-card border border-line bg-surface px-4 py-3 shadow-raised lg:-bottom-5 lg:left-5">
      <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-subtle">
        Prochaine disponibilité
      </p>
      <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-ink">
        <Clock3 size={14} className="text-sand-deep" aria-hidden="true" />
        Aujourd'hui · 14:00 – 16:00
      </p>
    </div>
  );
}

export default function HomePage() {
  const { isAuthenticated, isGestionnaire, user } = useAuth();

  return (
    <div className="space-y-16 sm:space-y-20">
      {/* ── Hero : image gauche · texte · image droite ─────────────── */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-[0.75fr_1.55fr_0.75fr] lg:items-center lg:gap-8">
        <div className="order-1 col-span-2 lg:order-2 lg:col-span-1">
          <Badge variant="sand" className="uppercase tracking-[0.14em]">
            Salles d'étude & de travail · Algérie
          </Badge>

          <h1 className="mt-6 text-[2.125rem] font-bold leading-[1.08] tracking-tight text-ink sm:text-[2.75rem] lg:text-[3rem]">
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

        <div className="relative order-2 lg:order-1">
          <Photo
            src="/img/hero-left.jpg"
            alt="Étudiante travaillant au calme dans une salle d'étude"
            label="Salle d'étude"
            priority
            className="aspect-[4/3] rounded-panel border border-line lg:aspect-[3/4]"
          />
        </div>

        <div className="relative order-3">
          <Photo
            src="/img/hero-right.jpg"
            alt="Salle de conférence prête pour une réunion"
            label="Salle de conférence"
            priority
            className="aspect-[4/3] rounded-panel border border-line lg:aspect-[3/4]"
          />
          <AvailabilityCard />
        </div>
      </section>

      {/* ── Services : grande carte photo + deux cartes ────────────── */}
      <section>
        <PageHeader
          eyebrow="Nos services"
          title="Tout ce qu'il faut pour étudier au calme"
          description="Un parcours simple pour les étudiants, des outils concrets pour les gestionnaires."
        />

        <div className="grid gap-5 lg:grid-cols-3">
          {/* Carte phare, photo en fond + voile sombre */}
          <article
            className="relative flex min-h-[20rem] flex-col justify-end overflow-hidden rounded-panel border border-line bg-ink p-7 text-white lg:col-span-2 lg:min-h-[24rem]"
            style={{
              backgroundImage:
                "linear-gradient(180deg, rgba(21,19,15,0.10) 0%, rgba(21,19,15,0.55) 55%, rgba(21,19,15,0.92) 100%), url('/img/services-bg.jpg')",
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          >
            <span className="absolute right-5 top-5 rounded-full border border-white/25 bg-black/25 px-3 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-white/85 backdrop-blur">
              Bientôt disponible
            </span>

            <span className="flex size-12 items-center justify-center rounded-card border border-white/20 bg-white/10 text-white backdrop-blur">
              <Search size={20} aria-hidden="true" />
            </span>

            <h3 className="mt-5 font-display text-xl font-bold text-white sm:text-2xl">
              Catalogue &amp; recherche de salles
            </h3>
            <p className="mt-2.5 max-w-md text-sm leading-relaxed text-white/75">
              Filtrez par capacité, équipements, localisation et créneau
              disponible : la bonne salle en trois critères (US-07, US-08).
            </p>

            <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/85">
              {["Capacité", "Équipements", "Créneaux"].map((criterion) => (
                <li key={criterion} className="flex items-center gap-2">
                  <Check size={14} className="text-sand" aria-hidden="true" />
                  {criterion}
                </li>
              ))}
            </ul>
          </article>

          {/* Deux cartes empilées */}
          <div className="grid gap-5">
            {SERVICES.map((service) => {
              const allowed = !service.role || isGestionnaire;
              const open = service.available && allowed;
              const Icon = service.icon;

              const body = (
                <Card interactive className="h-full">
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex size-11 items-center justify-center rounded-card border border-line bg-canvas-soft text-ink">
                      <Icon size={19} aria-hidden="true" />
                    </span>
                    <Badge variant={open ? "success" : "neutral"}>
                      {open ? "Disponible" : "Bientôt"}
                    </Badge>
                  </div>
                  <h3 className="mt-4 font-display text-base font-semibold text-ink">
                    {service.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    {service.description}
                  </p>
                  <p
                    className={`mt-5 flex items-center gap-1.5 text-sm font-semibold ${
                      open ? "text-ink" : "text-subtle"
                    }`}
                  >
                    {open ? "Ouvrir" : "En développement"}
                    {open && (
                      <ArrowRight
                        size={15}
                        aria-hidden="true"
                        className="transition group-hover:translate-x-1"
                      />
                    )}
                  </p>
                </Card>
              );

              return open ? (
                <Link
                  key={service.title}
                  to={service.to}
                  className="group block"
                >
                  {body}
                </Link>
              ) : (
                <div key={service.title} className="group">
                  {body}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Étapes ─────────────────────────────────────────────────── */}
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
