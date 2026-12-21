import Reveal from "../motion/Reveal";

const ROW_ONE = [
  { src: "/img/strip-1.jpg", alt: "Couloir vitré d'un espace de coworking" },
  { src: "/img/strip-3.jpg", alt: "Réunion d'équipe autour d'un ordinateur" },
  { src: "/img/strip-4.jpg", alt: "Poste de travail avec ordinateur portable" },
  {
    src: "/img/strip-5.jpg",
    alt: "Mains gesticulant pendant une présentation",
  },
  { src: "/img/strip-6.jpg", alt: "Grande conférence dans un amphithéâtre" },
  { src: "/img/strip-2.jpg", alt: "Amphithéâtre rempli pour une conférence" },
];

const ROW_TWO = [
  { src: "/img/space-etude.jpg", alt: "Poste calme près d'une fenêtre" },
  { src: "/img/problem-1.jpg", alt: "Espace partagé très fréquenté" },
  { src: "/img/space-atelier.jpg", alt: "Atelier collaboratif en activité" },
  { src: "/img/problem-2.jpg", alt: "Réunion en cours dans une salle" },
  { src: "/img/space-lounge.jpg", alt: "Coin détente d'un espace de travail" },
  { src: "/img/space-reunion.jpg", alt: "Salle de réunion équipée" },
];

function Track({ items, reverse = false }) {
  // Deux jeux d'images : le décalage de -50 % boucle sans raccord visible.
  const track = [...items, ...items];

  return (
    <div className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
      <div
        className={`flex w-max gap-4 pr-4 ${
          reverse ? "anim-marquee-reverse" : "anim-marquee"
        } hover:[animation-play-state:paused]`}
      >
        {track.map((item, index) => (
          <div
            key={`${item.src}-${index}`}
            className="h-32 w-56 shrink-0 overflow-hidden rounded-panel border border-line shadow-card sm:h-40 sm:w-72"
          >
            <img
              src={item.src}
              alt={index >= items.length ? "" : item.alt}
              loading="lazy"
              aria-hidden={index >= items.length ? "true" : undefined}
              className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Deux bandes de photos qui défilent en sens inverse (arrêt au survol). */
export default function MarqueeStrip() {
  return (
    <Reveal from="up" duration={700} className="space-y-4">
      <p className="text-center text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-subtle">
        Un aperçu des espaces qui vous attendent
      </p>
      <Track items={ROW_ONE} />
      <Track items={ROW_TWO} reverse />
    </Reveal>
  );
}
