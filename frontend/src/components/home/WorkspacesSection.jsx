import {
  ArrowRight,
  Check,
  FileText,
  KeyRound,
  MapPin,
  Phone,
  Search,
  Wallet,
} from "lucide-react";
import Reveal from "../motion/Reveal";
import Badge from "../ui/Badge";
import { ButtonLink } from "../ui/Button";
import Card from "../ui/Card";
import PageHeader from "../ui/PageHeader";

const VILLES = [
  "Béjaïa",
  "Alger",
  "Oran",
  "Constantine",
  "Annaba",
  "Sétif",
  "Tizi Ouzou",
  "Batna",
];

const OFFRES = [
  {
    nom: "ABP Space",
    categorie: "Coworking & incubateur",
    quartier: "Quartier Seghir (Promotion Allouache)",
    format: "Bureaux privatifs équipés, postes dédiés, domiciliation notariale",
    tarif: "Sur devis",
    conditions:
      "Formules flexibles du jour à l'année, accès salle de réunion inclus",
    contact: "0660 51 08 07 / 034 16 31 84",
    source: "Facebook ABP Space",
    featured: true,
  },
  {
    nom: "Big Center",
    categorie: "Centre d'affaires",
    quartier: "Boulevard Krim Belkacem (Edimco)",
    format:
      "Plateaux et bureaux de service (ex. ~100 m² rénovés, climatisation centrale)",
    tarif: "Sur demande",
    conditions: "Auprès du service commercial du centre",
    contact: "0770 89 84 95 / 034 11 37 53",
    source: "Big Center",
  },
  {
    nom: "Étages de service",
    categorie: "Petites & moyennes surfaces",
    quartier: "Tobal, Ihaddaden, Targa Ouzemour, Cité Remla",
    format:
      "55 m² à 105 m² (souvent divisés en 3 à 4 pièces + sanitaires/kitchenette)",
    tarif: "40 000 à 90 000 DA / mois",
    conditions: "Loyer médian constaté : ~60 000 DA/mois",
    contact: "Bejaia Immobilière Awal : 0662 13 90 03",
    source: "Annonces DarJadida",
  },
  {
    nom: "Grands plateaux / Open Space",
    categorie: "Grandes surfaces",
    quartier: "Centre-ville, Somacob, Quartier Seghir, Bd de la Liberté",
    format:
      "150 m² à 420 m² (open space ou cloisonnable, idéal centre d'appel ou entreprise)",
    tarif: "135 000 à 500 000 DA / mois",
    conditions: "Avance de 6 à 12 mois souvent exigée",
    contact: "Agc-Immob-Rayane : 0798 10 51 74",
    source: "Ouedkniss Immobilier",
  },
];

const POINTS_CLES = [
  {
    icon: Search,
    titre: "Une recherche locale, partout en Algérie",
    texte:
      "Filtrez par ville, quartier, capacité et équipements pour trouver la salle ou le bureau le plus proche de chez vous, où que vous soyez.",
  },
  {
    icon: KeyRound,
    titre: "Clés en main ou nus",
    texte:
      "À Béjaïa, seul ABP Space propose de vrais bureaux privatifs meublés avec internet haut débit, ménage et domiciliation sans engagement lourd. Les autres offres sont des étages de service vides à meubler vous-même.",
  },
  {
    icon: FileText,
    titre: "Conditions de bail",
    texte:
      "Pour un local ou un étage de service via une agence partenaire (Alliance Immobilier, Agc-Immob-Rayane, Bejaia Immobilière Awal), prévoyez généralement 12 mois d'avance sur le loyer ainsi qu'un mois d'honoraires d'agence.",
  },
];

export default function WorkspacesSection() {
  return (
    <section id="espaces-pro">
      <PageHeader
        eyebrow="Près de chez vous · Algérie"
        title="Des espaces de travail dans votre ville"
        description="Salles d'étude, salles de réunion et bureaux professionnels : trouvez l'espace le plus proche de chez vous, à Béjaïa comme dans les autres villes d'Algérie."
      />

      {/* Grand visuel de salle de réunion en arrière-plan */}
      <Reveal from="zoom" duration={850}>
        <div className="relative overflow-hidden rounded-panel border border-line bg-ink text-white shadow-raised">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage:
                "linear-gradient(90deg, rgba(21,19,15,0.94) 0%, rgba(21,19,15,0.78) 48%, rgba(21,19,15,0.28) 100%), url('/img/hero-right.jpg')",
            }}
            aria-hidden="true"
          />
          <div className="relative flex min-h-[23rem] flex-col justify-end gap-8 p-7 sm:min-h-[27rem] sm:p-10 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/25 px-3 py-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-white/85 backdrop-blur">
                <MapPin size={13} className="text-sand" aria-hidden="true" />
                Salles d'étude, réunion &amp; bureaux · Algérie
              </span>
              <h2 className="mt-5 font-display text-2xl font-bold leading-tight text-white sm:text-4xl">
                Un espace de travail à deux pas de chez vous.
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
                Que vous soyez étudiant, freelance ou entreprise, comparez les
                salles et bureaux disponibles près de vous, selon votre budget
                et votre créneau.
              </p>

              <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/85">
                {[
                  "Recherche par ville",
                  "Disponibilités en temps réel",
                  "Réservation instantanée",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <Check size={14} className="text-sand" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>

              <div className="mt-7">
                <ButtonLink to="/salles" variant="secondary">
                  Trouver une salle près de moi
                  <ArrowRight size={16} aria-hidden="true" />
                </ButtonLink>
              </div>
            </div>

            <div className="max-w-xs rounded-card border border-white/15 bg-black/30 p-4 backdrop-blur">
              <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-white/60">
                À retenir
              </p>
              <p className="mt-2 text-sm leading-relaxed text-white/85">
                Des salles d'étude aux bureaux privatifs, en passant par les
                grands plateaux : un aperçu national, avec un zoom sur le marché
                de Béjaïa.
              </p>
            </div>
          </div>
        </div>
      </Reveal>

      {/* Bandeau de recherche locale multi-villes */}
      <Reveal from="up" delay={80} duration={700} className="mt-6">
        <div className="flex flex-col gap-4 rounded-card border border-line bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-control border border-line bg-canvas-soft text-ink">
              <MapPin size={17} aria-hidden="true" />
            </span>
            <div>
              <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-sand-deep">
                Recherche locale
              </p>
              <p className="mt-0.5 text-sm font-semibold text-ink">
                Votre ville, votre quartier, votre salle.
              </p>
            </div>
          </div>

          <ul
            className="flex flex-wrap gap-2"
            aria-label="Principales villes couvertes"
          >
            {VILLES.map((ville, index) => (
              <li
                key={ville}
                className={[
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium",
                  index === 0
                    ? "border-ink bg-ink text-white"
                    : "border-line bg-canvas-soft text-muted",
                ].join(" ")}
              >
                {ville}
                {index === 0 && (
                  <span className="text-[0.625rem] font-normal text-white/65">
                    · exemple
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </Reveal>

      {/* Cartes comparatives : exemple local */}
      <div className="mt-8 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sand-deep">
            Exemple de marché local · Béjaïa
          </p>
          <h3 className="mt-1 font-display text-xl font-bold text-ink">
            Bureaux &amp; espaces pro à Béjaïa
          </h3>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-muted">
          Ces offres illustrent le type d'espaces que la plateforme référence à
          Béjaïa ; le même principe sera décliné dans les autres villes.
        </p>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {OFFRES.map((offre, index) => (
          <Reveal
            key={offre.nom}
            from={index % 2 === 0 ? "left" : "right"}
            delay={index * 90}
            duration={750}
          >
            <Card
              padded={false}
              interactive
              className="flex h-full flex-col p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Badge variant={offre.featured ? "ink" : "sand"}>
                    {offre.categorie}
                  </Badge>
                  <h3 className="mt-3 font-display text-lg font-semibold text-ink">
                    {offre.nom}
                  </h3>
                </div>
                {offre.featured && <Badge variant="success">Clé en main</Badge>}
              </div>

              <p className="mt-2 flex items-start gap-1.5 text-sm text-muted">
                <MapPin
                  size={14}
                  className="mt-0.5 shrink-0 text-sand-deep"
                  aria-hidden="true"
                />
                {offre.quartier}
              </p>

              <p className="mt-3 text-sm leading-relaxed text-body">
                {offre.format}
              </p>

              <div className="mt-4 rounded-control border border-line bg-canvas-soft p-3.5">
                <p className="flex items-center gap-2 font-display text-sm font-bold text-ink">
                  <Wallet
                    size={15}
                    className="text-sand-deep"
                    aria-hidden="true"
                  />
                  {offre.tarif}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  {offre.conditions}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-xs">
                <p className="flex items-center gap-1.5 text-body">
                  <Phone
                    size={13}
                    className="text-sand-deep"
                    aria-hidden="true"
                  />
                  {offre.contact}
                </p>
                <p className="text-subtle">Source : {offre.source}</p>
              </div>
            </Card>
          </Reveal>
        ))}
      </div>

      {/* Points clés */}
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {POINTS_CLES.map((point, index) => {
          const Icon = point.icon;
          return (
            <Reveal
              key={point.titre}
              from="up"
              delay={index * 100}
              duration={700}
            >
              <Card className="h-full">
                <span className="flex size-10 items-center justify-center rounded-control border border-line bg-canvas-soft text-ink">
                  <Icon size={17} aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-base font-semibold text-ink">
                  {point.titre}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {point.texte}
                </p>
              </Card>
            </Reveal>
          );
        })}
      </div>

      <p className="mt-5 text-xs leading-relaxed text-subtle">
        Tarifs, surfaces et disponibilités indicatifs pour Béjaïa — à confirmer
        directement auprès des agences et des centres d'affaires. Les autres
        villes seront ajoutées progressivement.
      </p>
    </section>
  );
}
