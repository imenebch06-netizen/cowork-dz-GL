import { Handshake, MapPin, Phone, Star } from "lucide-react";
import Reveal from "../motion/Reveal";
import Badge from "../ui/Badge";
import Card from "../ui/Card";
import PageHeader from "../ui/PageHeader";

const INSTITUTIONS = [
  {
    nom: "CNRC",
    sousTitre: "Centre National du Registre du Commerce",
    type: "Institution",
    logo: "/img/partners/cnrc.svg",
    logoAlt: "Logo du CNRC",
    logoClassName: "h-14 w-auto",
  },
  {
    nom: "ESTIN",
    sousTitre: "École Supérieure en Sciences et Technologies de l'Informatique",
    type: "École partenaire",
    logo: "/img/partners/estin.svg",
    logoAlt: "Logo de l'ESTIN",
    logoClassName: "h-6 w-auto sm:h-7",
  },
];

const AGENCES = [
  {
    nom: "Alliance Immobilier",
    type: "Corporate & B2B",
    specialite:
      "Bureaux, plateaux professionnels et foncier commercial, en plus du résidentiel.",
    localisation: "SOMACOB · Bd Krim Belkacem (Edimco)",
    phones: ["0770 11 78 80"],
    note: "4,6",
    avis: "20 avis",
    monogram: "AI",
    accent: "ink",
  },
  {
    nom: "Agc-Immob-Rayane",
    type: "Grands plateaux",
    specialite:
      "Location de grands plateaux de 150 à 400 m² et d'espaces commerciaux à Béjaïa ville et Edimco.",
    localisation: "Cité SOMACOB / Edimco, Rue Boumdaoui Nacer, Bloc A",
    phones: ["0798 10 51 74"],
    note: "5,0",
    avis: "29 avis",
    monogram: "AR",
    accent: "sand",
  },
  {
    nom: "Bejaia Immobilière Awal",
    type: "Agence agréée · depuis 2001",
    specialite:
      "Baux pour professions libérales et locaux administratifs à Edimco et en centre-ville.",
    localisation: "Edimco & centre-ville · Béjaïa",
    phones: ["0662 13 90 03", "034 12 85 43"],
    note: "4,0",
    avis: "5 avis",
    monogram: "BA",
    accent: "ink",
  },
];

function InstitutionCard({ partenaire, index }) {
  return (
    <Reveal
      from={index === 0 ? "left" : "right"}
      delay={index * 90}
      duration={750}
    >
      <Card interactive className="flex h-full items-center gap-5">
        <div className="flex h-24 w-28 shrink-0 items-center justify-center rounded-control border border-line bg-white p-3 sm:w-32">
          <img
            src={partenaire.logo}
            alt={partenaire.logoAlt}
            loading="lazy"
            className={`max-w-full object-contain ${partenaire.logoClassName}`}
          />
        </div>
        <div className="min-w-0">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-sand-deep">
            {partenaire.type}
          </p>
          <h3 className="mt-1 font-display text-lg font-bold text-ink">
            {partenaire.nom}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            {partenaire.sousTitre}
          </p>
        </div>
      </Card>
    </Reveal>
  );
}

function AgencyCard({ agence, index }) {
  const isSand = agence.accent === "sand";

  return (
    <Reveal from="up" delay={index * 90} duration={750}>
      <Card
        padded={false}
        interactive
        className="flex h-full flex-col p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <span
            className={[
              "flex size-12 shrink-0 flex-col items-center justify-center rounded-control border",
              isSand
                ? "border-sand/40 bg-sand-soft text-sand-deep"
                : "border-ink/15 bg-ink text-white",
            ].join(" ")}
            aria-hidden="true"
          >
            <span className="font-display text-base font-bold leading-none tracking-tight">
              {agence.monogram}
            </span>
            <span className="mt-1 h-0.5 w-4 rounded-full bg-current opacity-40" />
          </span>

          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas-soft px-2.5 py-1 text-xs font-semibold text-ink"
            aria-label={`Note ${agence.note} sur 5, ${agence.avis}`}
          >
            <Star
              size={12}
              className="fill-sand text-sand"
              aria-hidden="true"
            />
            {agence.note}
            <span className="font-normal text-muted">({agence.avis})</span>
          </span>
        </div>

        <p className="mt-4 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-sand-deep">
          {agence.type}
        </p>
        <h3 className="mt-1 font-display text-lg font-bold text-ink">
          {agence.nom}
        </h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-body">
          {agence.specialite}
        </p>

        <div className="mt-4 space-y-2 border-t border-line pt-4 text-xs">
          <p className="flex items-start gap-2 leading-relaxed text-muted">
            <MapPin
              size={14}
              className="mt-0.5 shrink-0 text-sand-deep"
              aria-hidden="true"
            />
            {agence.localisation}
          </p>
          <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-body">
            <Phone
              size={13}
              className="shrink-0 text-sand-deep"
              aria-hidden="true"
            />
            {agence.phones.map((phone, phoneIndex) => (
              <span key={phone} className="inline-flex items-center gap-1.5">
                {phoneIndex > 0 && <span className="text-subtle">/</span>}
                <a
                  href={`tel:${phone.replace(/\s+/g, "")}`}
                  className="font-semibold text-ink underline-offset-2 hover:underline"
                >
                  {phone}
                </a>
              </span>
            ))}
          </p>
        </div>
      </Card>
    </Reveal>
  );
}

export default function PartnersSection() {
  return (
    <section>
      <PageHeader
        eyebrow="Partenaires"
        title="Un écosystème local qui nous accompagne"
        description="Institutions, agences immobilières et établissement de formation : des acteurs de proximité qui facilitent l'accès aux espaces de travail à Béjaïa."
        actions={
          <Badge variant="sand" className="h-fit">
            <Handshake size={13} aria-hidden="true" />
            Réseau local
          </Badge>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {INSTITUTIONS.map((partenaire, index) => (
          <InstitutionCard
            key={partenaire.nom}
            partenaire={partenaire}
            index={index}
          />
        ))}
      </div>

      <div className="mt-8 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sand-deep">
            Agences partenaires à Béjaïa
          </p>
          <h3 className="mt-1 font-display text-xl font-bold text-ink">
            Trois agences ciblées bureaux &amp; plateaux
          </h3>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-muted">
          Sélectionnées pour leur expertise sur Edimco, SOMACOB, le centre-ville
          et les locaux professionnels.
        </p>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {AGENCES.map((agence, index) => (
          <AgencyCard key={agence.nom} agence={agence} index={index} />
        ))}
      </div>

      <p className="mt-5 text-xs leading-relaxed text-subtle">
        Coordonnées et notes indicatives, à confirmer auprès des agences. Les
        logos officiels des agences seront ajoutés dès réception.
      </p>
    </section>
  );
}
