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
import HeroSection from "../components/home/HeroSection";
import MarqueeStrip from "../components/home/MarqueeStrip";
import PartnersSection from "../components/home/PartnersSection";
import ProblemsSection from "../components/home/ProblemsSection";
import ReviewsSection from "../components/home/ReviewsSection";
import SpacesSection from "../components/home/SpacesSection";
import StatsBand from "../components/home/StatsBand";
import WorkspacesSection from "../components/home/WorkspacesSection";
import ZelligePattern from "../components/home/ZelligePattern";
import Reveal from "../components/motion/Reveal";
import Badge from "../components/ui/Badge";
import { ButtonLink } from "../components/ui/Button";
import Card from "../components/ui/Card";
import PageHeader from "../components/ui/PageHeader";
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

export default function HomePage() {
  const { isGestionnaire } = useAuth();

  return (
    <div className="space-y-16 sm:space-y-20">
      <HeroSection />
      <StatsBand />
      <MarqueeStrip />

      {/* ── Services : grande carte photo + deux cartes ────────────── */}
      <section>
        <PageHeader
          eyebrow="Nos services"
          title="Tout ce qu'il faut pour étudier au calme"
          description="Un parcours simple pour les étudiants, des outils concrets pour les gestionnaires."
        />

        <div className="grid gap-5 lg:grid-cols-3">
          {/* Carte phare, photo en fond + voile sombre */}
          <Reveal from="left" duration={850} className="lg:col-span-2">
            <article
              className="relative flex h-full min-h-[20rem] flex-col justify-end overflow-hidden rounded-panel border border-line bg-ink p-7 text-white lg:min-h-[24rem]"
              style={{
                backgroundImage:
                  "linear-gradient(180deg, rgba(23,20,15,0.10) 0%, rgba(23,20,15,0.55) 55%, rgba(23,20,15,0.92) 100%), url('/img/services-bg.jpg')",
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
          </Reveal>

          {/* Deux cartes empilées */}
          <div className="grid gap-5">
            {SERVICES.map((service, index) => {
              const allowed = !service.role || isGestionnaire;
              const open = service.available && allowed;
              const Icon = service.icon;

              const body = (
                <Card interactive className="h-full">
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex size-11 items-center justify-center rounded-t-full rounded-b-card border border-line bg-canvas-soft text-ink">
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
                      open ? "text-forest" : "text-subtle"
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

              return (
                <Reveal
                  key={service.title}
                  from="right"
                  delay={150 + index * 130}
                  duration={850}
                >
                  {open ? (
                    <Link to={service.to} className="group block">
                      {body}
                    </Link>
                  ) : (
                    <div className="group">{body}</div>
                  )}
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Salles publiées (pull API) ─────────────────────────────── */}
      <SpacesSection />

      {/* ── Espaces pro & recherche locale (ajout provisoire) ─────── */}
      <WorkspacesSection />

      {/* ── Avis clients en mouvement ──────────────────────────────── */}
      <ReviewsSection />

      {/* ── Partenaires locaux ─────────────────────────────────────── */}
      <PartnersSection />

      {/* ── Problèmes → solutions ──────────────────────────────────── */}
      <ProblemsSection />

      {/* ── Étapes + appel à l'action ──────────────────────────────── */}
      <Reveal from="up" duration={800}>
        <section className="relative overflow-hidden rounded-t-[2.5rem] rounded-b-panel border border-line bg-surface p-7 sm:p-10">
          <ZelligePattern className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 text-forest/[0.06]" />
          <div className="relative grid gap-8 sm:grid-cols-3">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.title}>
                  <div className="flex items-center gap-3">
                    <span className="flex size-9 items-center justify-center rounded-full bg-forest text-sm font-bold text-white">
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

          <div className="relative mt-8 flex flex-col items-start justify-between gap-4 border-t border-line pt-7 sm:flex-row sm:items-center">
            <p className="font-display text-lg font-bold text-ink">
              Une salle libre près de vous, dès aujourd'hui.
            </p>
            <ButtonLink to="/register">
              Réserver ma première salle
              <ArrowRight size={16} aria-hidden="true" />
            </ButtonLink>
          </div>
        </section>
      </Reveal>
    </div>
  );
}
