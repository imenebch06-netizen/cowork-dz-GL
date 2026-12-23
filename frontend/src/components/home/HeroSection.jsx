import { ArrowRight, Clock3 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Parallax from "../motion/Parallax";
import Reveal from "../motion/Reveal";
import Badge from "../ui/Badge";
import { ButtonLink } from "../ui/Button";
import Photo from "../ui/Photo";
import { useAuth } from "../../context/auth-context";

const HERO_BACKGROUNDS = [
  "/img/space-reunion.jpg",
  "/img/services-bg.jpg",
  "/img/hero-right.jpg",
];

const BACKGROUND_HOLD_MS = 7000;
const BACKGROUND_FADE_MS = 1800;
const BACKGROUND_OPACITY = 0.42;

function HeroBackground() {
  const [current, setCurrent] = useState(0);
  const [previous, setPrevious] = useState(null);
  const [visible, setVisible] = useState(false);
  const currentRef = useRef(0);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setVisible(true));
    const reducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      return () => cancelAnimationFrame(frame);
    }

    let fadeTimer = null;
    const interval = window.setInterval(() => {
      const previousIndex = currentRef.current;
      const nextIndex = (previousIndex + 1) % HERO_BACKGROUNDS.length;
      currentRef.current = nextIndex;

      setPrevious(previousIndex);
      setCurrent(nextIndex);
      window.clearTimeout(fadeTimer);
      fadeTimer = window.setTimeout(
        () => setPrevious(null),
        BACKGROUND_FADE_MS
      );
    }, BACKGROUND_HOLD_MS);

    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(interval);
      window.clearTimeout(fadeTimer);
    };
  }, []);

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {HERO_BACKGROUNDS.map((src, index) => {
        const isCurrent = index === current;
        const isPrevious = index === previous;
        const show = isCurrent ? visible : isPrevious;

        return (
          <div
            key={src}
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: `url('${src}')`,
              opacity: show ? BACKGROUND_OPACITY : 0,
              zIndex: isCurrent ? 2 : isPrevious ? 1 : 0,
              transform: isCurrent ? "scale(1)" : "scale(1.05)",
              transition: `opacity ${BACKGROUND_FADE_MS}ms ease-in-out, transform ${
                BACKGROUND_HOLD_MS + BACKGROUND_FADE_MS
              }ms ease-out`,
              willChange: "opacity, transform",
            }}
          />
        );
      })}

      {/* Voile ivoire discret pour garder le texte lisible */}
      <div
        className="absolute inset-0"
        style={{
          zIndex: 3,
          background:
            "linear-gradient(100deg, rgba(246,241,232,0.45) 0%, rgba(246,241,232,0.30) 35%, rgba(246,241,232,0.10) 65%, rgba(246,241,232,0) 100%)",
        }}
      />

      {/* Fondu bas : la photo se dissout dans le fond ivoire de la page */}
      <div
        className="absolute inset-x-0 bottom-0 h-48 sm:h-64"
        style={{
          zIndex: 4,
          background:
            "linear-gradient(to top, var(--dz-canvas) 0%, rgba(246,241,232,0.92) 20%, rgba(246,241,232,0.65) 45%, rgba(246,241,232,0.28) 72%, rgba(246,241,232,0) 100%)",
        }}
      />
    </div>
  );
}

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
    <section className="relative isolate left-1/2 -mt-10 w-screen -translate-x-1/2 overflow-hidden bg-canvas">
      {/* Grande image de salle de réunion en arrière-plan, en fondu lent */}
      <HeroBackground />

      <div className="relative z-10 mx-auto flex min-h-[calc(100svh-4rem)] w-full max-w-[var(--dz-container)] items-center px-5 py-12 sm:py-16 lg:py-20">
        <div className="relative z-10 grid w-full grid-cols-2 gap-4 lg:grid-cols-[0.75fr_1.55fr_0.75fr] lg:items-center lg:gap-8">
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
                  className="aspect-[4/3] rounded-t-[999px] rounded-b-2xl border border-line shadow-float lg:aspect-[3/4]"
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
              <p className="mt-5 max-w-lg text-[0.9375rem] leading-relaxed text-body sm:text-base">
                DZ‑Cowork réunit étudiants et gestionnaires sur une même
                plateforme : disponibilités en temps réel, réservation
                instantanée et suivi simplifié des demandes.
              </p>
            </Reveal>

            <Reveal from="up" delay={320} duration={700}>
              <div className="mt-8 flex flex-wrap gap-3">
                {isAuthenticated ? (
                  <>
                    <ButtonLink
                      to={isGestionnaire ? "/gestion" : "/"}
                      size="lg"
                    >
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
                  className="aspect-[4/3] rounded-t-[999px] rounded-b-2xl border border-line shadow-float lg:aspect-[3/4]"
                />
              </Parallax>
            </div>
            <AvailabilityCard />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
