import { ArrowRight, Clock3 } from "lucide-react";
import Parallax from "../motion/Parallax";
import Reveal from "../motion/Reveal";
import Badge from "../ui/Badge";
import { ButtonLink } from "../ui/Button";
import Photo from "../ui/Photo";
import { useAuth } from "../../context/auth-context";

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

export default function HeroSection() {
  const { isAuthenticated, isGestionnaire, user } = useAuth();

  return (
    <section className="grid grid-cols-2 gap-4 lg:grid-cols-[0.75fr_1.55fr_0.75fr] lg:items-center lg:gap-8">
      {/* Colonne gauche : photo étudiants qui flotte */}
      <Reveal
        from="left"
        duration={900}
        className="relative order-2 lg:order-1"
      >
        <div className="anim-float">
          <Parallax strength={22}>
            <Photo
              src="/img/hero-left.jpg"
              alt="Étudiants installés autour d'une table dans un espace de travail partagé"
              label="Salle d'étude"
              priority
              className="aspect-[4/3] rounded-panel border border-line shadow-float lg:aspect-[3/4]"
            />
          </Parallax>
        </div>
        <span className="absolute -right-2 -top-3 rounded-full border border-line bg-surface px-3 py-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-ink shadow-raised sm:-right-4">
          8 places · Wi‑Fi
        </span>
      </Reveal>

      {/* Colonne centrale : message */}
      <div className="order-1 col-span-2 lg:order-2 lg:col-span-1">
        <Reveal from="up" duration={600}>
          <Badge variant="sand" className="uppercase tracking-[0.14em]">
            Salles d'étude &amp; de travail · Algérie
          </Badge>
        </Reveal>

        <Reveal from="up" delay={120} duration={700}>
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
        </Reveal>

        <Reveal from="up" delay={220} duration={700}>
          <p className="mt-5 max-w-lg text-[0.9375rem] leading-relaxed text-muted sm:text-base">
            DZ‑Cowork réunit étudiants et gestionnaires sur une même plateforme
            : disponibilités en temps réel, réservation instantanée et suivi
            simplifié des demandes.
          </p>
        </Reveal>

        <Reveal from="up" delay={320} duration={700}>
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
        </Reveal>
      </div>

      {/* Colonne droite : photo salle de réunion qui flotte */}
      <Reveal from="right" duration={900} className="relative order-3">
        <div className="anim-float-slow">
          <Parallax strength={-18}>
            <Photo
              src="/img/hero-right.jpg"
              alt="Salle de réunion prête à accueillir une équipe"
              label="Salle de réunion"
              priority
              className="aspect-[4/3] rounded-panel border border-line shadow-float lg:aspect-[3/4]"
            />
          </Parallax>
        </div>
        <AvailabilityCard />
      </Reveal>
    </section>
  );
}
