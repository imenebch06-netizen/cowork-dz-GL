import { CalendarCheck, CheckCircle2, Search } from "lucide-react";
import Reveal from "../motion/Reveal";
import ZelligePattern from "./ZelligePattern";

const STEPS = [
  {
    number: "01",
    icon: Search,
    title: "Choisir",
    description:
      "Parcourez les salles publiées par les gestionnaires : ville, capacité et équipements sont indiqués sur chaque fiche.",
  },
  {
    number: "02",
    icon: CalendarCheck,
    title: "Réserver",
    description:
      "Repérez un créneau qui vous convient et préparez votre réservation depuis la fiche de la salle.",
  },
  {
    number: "03",
    icon: CheckCircle2,
    title: "Confirmer",
    description:
      "Retrouvez le récapitulatif de votre demande et suivez son statut depuis votre espace personnel.",
  },
];

export default function StepsSection() {
  return (
    <section aria-labelledby="how-it-works-title" className="relative">
      <ZelligePattern className="pointer-events-none absolute right-0 top-0 hidden h-28 w-56 text-terracotta/[0.06] lg:block" />

      <div className="max-w-2xl">
        <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-forest">
          Comment ça marche
        </p>
        <h2
          id="how-it-works-title"
          className="mt-3 font-editorial text-3xl font-semibold tracking-tight text-coal sm:text-4xl"
        >
          Trois étapes, sans détour.
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-warm-muted sm:text-base">
          Un parcours simple pour trouver la bonne salle et réserver votre
          créneau.
        </p>
      </div>

      <ol className="mt-9 grid gap-4 md:grid-cols-3">
        {STEPS.map((step, index) => {
          const Icon = step.icon;

          return (
            <Reveal
              as="li"
              key={step.number}
              from="up"
              delay={index * 90}
              duration={520}
              className="group relative rounded-2xl border border-warm-line bg-[#fbf8f2]/70 p-6 transition duration-200 ease-out hover:border-forest/30 hover:bg-[#fbf8f2]"
            >
              <div className="flex items-start justify-between gap-4">
                <span className="font-editorial text-4xl font-medium leading-none text-terracotta">
                  {step.number}
                </span>
                <span className="flex size-10 items-center justify-center rounded-full border border-warm-line bg-ivory text-forest transition duration-200 group-hover:border-forest/30">
                  <Icon size={18} aria-hidden="true" />
                </span>
              </div>

              <h3 className="mt-6 font-editorial text-xl font-semibold text-coal">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-warm-muted">
                {step.description}
              </p>
            </Reveal>
          );
        })}
      </ol>
    </section>
  );
}
