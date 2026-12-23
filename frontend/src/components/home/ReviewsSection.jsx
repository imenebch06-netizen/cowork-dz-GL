import { Quote, Star } from "lucide-react";
import Reveal from "../motion/Reveal";
import Card from "../ui/Card";
import PageHeader from "../ui/PageHeader";

const AVIS_ROW_ONE = [
  {
    nom: "Lina B.",
    role: "Étudiante en informatique · Béjaïa",
    note: 5,
    texte:
      "J'ai trouvé une salle calme entre deux cours en moins d'une minute. La réservation est claire et le créneau était vraiment disponible.",
  },
  {
    nom: "Yacine M.",
    role: "Étudiant en master · Alger",
    note: 5,
    texte:
      "Le suivi dans « Mon espace » est pratique : je vois tout de suite mes réservations à venir et je n'ai plus besoin d'appeler.",
  },
  {
    nom: "Nadia K.",
    role: "Gestionnaire · Salle de réunion",
    note: 5,
    texte:
      "Je publie mes salles et je suis les demandes sans tableur. Le tableau de bord me fait gagner un temps précieux.",
  },
  {
    nom: "Sofiane A.",
    role: "Étudiant en gestion · Tizi Ouzou",
    note: 4,
    texte:
      "Très bonne expérience pour les révisions en groupe. J'aurais aimé encore plus de salles près de la fac, mais l'outil est top.",
  },
];

const AVIS_ROW_TWO = [
  {
    nom: "Imène T.",
    role: "Étudiante en droit · Béjaïa",
    note: 5,
    texte:
      "Les photos, la capacité et les équipements sont bien indiqués : on sait exactement dans quel espace on réserve.",
  },
  {
    nom: "Karim B.",
    role: "Responsable d'association",
    note: 5,
    texte:
      "Nous avons réservé une salle de réunion pour une réunion de projet. Confirmation immédiate et accueil impeccable.",
  },
  {
    nom: "Rania S.",
    role: "Étudiante en architecture · Sétif",
    note: 5,
    texte:
      "L'interface est fluide, les statuts sont compréhensibles et on retrouve facilement ses anciennes réservations.",
  },
  {
    nom: "Mehdi L.",
    role: "Jeune entrepreneur · Béjaïa",
    note: 4,
    texte:
      "Une plateforme vraiment utile pour repérer les espaces de travail et les bureaux disponibles dans la région.",
  },
];

function Stars({ note, size = 14 }) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`Note : ${note} sur 5`}
    >
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          size={size}
          aria-hidden="true"
          className={
            index < note
              ? "fill-sand text-sand"
              : "fill-transparent text-line-strong"
          }
        />
      ))}
    </span>
  );
}

function AvisCard({ avis, duplicate = false }) {
  const initial = avis.nom.charAt(0);

  return (
    <Card
      padded={false}
      className="flex w-[19rem] shrink-0 flex-col p-5 sm:w-[22rem] sm:p-6"
      aria-hidden={duplicate ? "true" : undefined}
    >
      <div className="flex items-start justify-between gap-3">
        <Stars note={avis.note} />
        <Quote size={18} className="text-sand" aria-hidden="true" />
      </div>
      <p className="mt-4 flex-1 text-sm leading-relaxed text-body">
        “{avis.texte}”
      </p>
      <div className="mt-5 flex items-center gap-3 border-t border-line pt-4">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sand-soft text-xs font-bold text-sand-deep">
          {initial}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">{avis.nom}</p>
          <p className="truncate text-xs text-muted">{avis.role}</p>
        </div>
      </div>
    </Card>
  );
}

function AvisTrack({ items, reverse = false }) {
  const track = [...items, ...items];

  return (
    <div className="overflow-hidden py-1 [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]">
      <div
        className={`flex w-max gap-4 pr-4 ${
          reverse ? "anim-marquee-reverse" : "anim-marquee"
        } hover:[animation-play-state:paused]`}
      >
        {track.map((avis, index) => (
          <AvisCard
            key={`${avis.nom}-${index}`}
            avis={avis}
            duplicate={index >= items.length}
          />
        ))}
      </div>
    </div>
  );
}

export default function ReviewsSection() {
  return (
    <section>
      <PageHeader
        eyebrow="Avis clients"
        title="Ils réservent, ils reviennent"
        description="Des retours d'étudiants, de gestionnaires et d'équipes qui utilisent DZ-Cowork au quotidien."
        actions={
          <div className="flex items-center gap-4 rounded-card border border-line bg-surface px-5 py-3 shadow-card">
            <p className="font-display text-3xl font-bold tracking-tight text-ink">
              4,9
              <span className="text-base font-semibold text-muted">/5</span>
            </p>
            <div>
              <Stars note={5} size={15} />
              <p className="mt-1 text-xs text-muted">128 avis clients</p>
            </div>
          </div>
        }
      />

      <Reveal from="up" duration={750} className="space-y-4">
        <AvisTrack items={AVIS_ROW_ONE} />
        <AvisTrack items={AVIS_ROW_TWO} reverse />
      </Reveal>

      <p className="mt-4 text-xs text-subtle">
        Avis de démonstration affichés à titre indicatif — les retours clients
        réels seront intégrés dès leur mise en ligne.
      </p>
    </section>
  );
}
