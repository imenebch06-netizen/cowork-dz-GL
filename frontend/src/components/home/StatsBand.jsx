import Reveal from "../motion/Reveal";

const STATS = [
  { value: "12", label: "salles partenaires" },
  { value: "380", label: "étudiants inscrits" },
  { value: "4", label: "wilayas couvertes" },
  { value: "30 s", label: "pour réserver" },
];

/** Bandeau de chiffres, dans le sillage du héros (valeur fictives DZ). */
export default function StatsBand() {
  return (
    <Reveal from="up" duration={700}>
      <section
        aria-label="DZ-Cowork en chiffres"
        className="grid grid-cols-2 gap-px overflow-hidden rounded-panel border border-line bg-line lg:grid-cols-4"
      >
        {STATS.map((stat) => (
          <div
            key={stat.label}
            className="bg-surface px-5 py-6 text-center sm:px-6 sm:py-7"
          >
            <p className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {stat.value}
            </p>
            <p className="mt-1 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-subtle sm:text-xs">
              {stat.label}
            </p>
          </div>
        ))}
      </section>
    </Reveal>
  );
}
