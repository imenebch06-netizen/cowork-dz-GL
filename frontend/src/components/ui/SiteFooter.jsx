import { Mail, MapPin, Phone, Send } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useToast } from "./toast-context";

/* Glyphes sociaux (lucide-react ne fournit plus les marques) */
function GlyphFacebook() {
  return <span className="text-[0.9375rem] font-bold leading-none">f</span>;
}

function GlyphInstagram() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5.5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function GlyphYoutube() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2" y="5.5" width="20" height="13" rx="4" fill="currentColor" />
      <path d="M10.2 9.2 16 12l-5.8 2.8z" fill="#15130F" />
    </svg>
  );
}

function GlyphLinkedin() {
  return <span className="text-[0.6875rem] font-bold leading-none">in</span>;
}

const INFORMATION_LINKS = [
  { label: "Accueil", to: "/" },
  { label: "Espace gestionnaire", to: "/gestion" },
  { label: "Se connecter", to: "/login" },
  { label: "Créer un compte", to: "/register" },
];

const HELP_LINKS = ["FAQ", "Confidentialité", "Conditions d'utilisation"];

const SERVICES = [
  { label: "Catalogue de salles", soon: true },
  { label: "Réservation en ligne", soon: true },
  { label: "Espace gestionnaire", to: "/gestion" },
  { label: "Tarifs étudiants", soon: true },
];

const SOCIALS = [
  { label: "Facebook", Glyph: GlyphFacebook },
  { label: "Instagram", Glyph: GlyphInstagram },
  { label: "YouTube", Glyph: GlyphYoutube },
  { label: "LinkedIn", Glyph: GlyphLinkedin },
];

function ColumnTitle({ children }) {
  return (
    <h3 className="font-display text-[0.8125rem] font-bold uppercase tracking-[0.16em] text-ink">
      {children}
    </h3>
  );
}

/** Lien interne ou mention « à venir » (aucun lien mort dans le footer). */
function FooterLink({ item }) {
  const { show } = useToast();

  if (item.to) {
    return (
      <Link
        to={item.to}
        className="text-sm text-muted transition hover:text-ink"
      >
        {item.label}
      </Link>
    );
  }

  if (item.href) {
    return (
      <a
        href={item.href}
        className="text-sm text-muted transition hover:text-ink"
      >
        {item.label}
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={() => show(`${item.label} : page à venir.`, "info")}
      className="text-sm text-muted transition hover:text-ink"
    >
      {item.label}
    </button>
  );
}

export default function SiteFooter() {
  const { show } = useToast();
  const [email, setEmail] = useState("");

  function handleNewsletter(event) {
    event.preventDefault();
    show(`Merci ! ${email} est inscrit(e) à la newsletter.`, "success");
    setEmail("");
  }

  return (
    <footer className="border-t border-line bg-canvas-soft">
      <div className="mx-auto max-w-[var(--dz-container)] px-5 py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.7fr_1fr_1fr_1fr_1.15fr]">
          {/* Marque + newsletter */}
          <div className="max-w-sm">
            <Link
              to="/"
              className="flex items-center gap-2.5 font-display text-[0.9375rem] font-extrabold tracking-tight text-ink"
            >
              <span className="flex size-8 items-center justify-center rounded-control bg-ink text-[0.6875rem] font-bold text-white">
                DZ
              </span>
              DZ‑Cowork
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              La plateforme algérienne qui réunit étudiants et gestionnaires
              autour de salles d'étude et de réunion disponibles.
            </p>

            <h3 className="mt-7 font-display text-base font-semibold text-ink">
              Restez informé
            </h3>
            <form
              onSubmit={handleNewsletter}
              className="mt-3 flex max-w-xs flex-wrap gap-2"
            >
              <label htmlFor="footer-newsletter" className="sr-only">
                Votre adresse e-mail
              </label>
              <input
                id="footer-newsletter"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="votre@email.dz"
                className="h-11 min-w-0 flex-1 rounded-control border border-line bg-surface px-3.5 text-sm text-body placeholder:text-subtle transition focus:border-ink/40 focus:outline-none focus:ring-2 focus:ring-ink/15"
              />
              <button
                type="submit"
                className="h-11 shrink-0 rounded-full bg-ink px-5 text-sm font-medium text-white transition hover:bg-ink-soft"
              >
                S'inscrire
              </button>
            </form>
            <p className="mt-2 text-xs text-subtle">
              Une actu par mois, pas de spam.
            </p>
          </div>

          {/* Informations */}
          <nav aria-label="Informations">
            <ColumnTitle>Informations</ColumnTitle>
            <ul className="mt-4 space-y-2.5">
              {INFORMATION_LINKS.map((item) => (
                <li key={item.label}>
                  <FooterLink item={item} />
                </li>
              ))}
            </ul>
          </nav>

          {/* Liens utiles */}
          <nav aria-label="Liens utiles">
            <ColumnTitle>Liens utiles</ColumnTitle>
            <ul className="mt-4 space-y-2.5">
              {HELP_LINKS.map((label) => (
                <li key={label}>
                  <FooterLink item={{ label }} />
                </li>
              ))}
              <li>
                <FooterLink
                  item={{
                    label: "Contact",
                    href: "mailto:contact@dzcowork.dz",
                  }}
                />
              </li>
            </ul>
          </nav>

          {/* Services */}
          <nav aria-label="Nos services">
            <ColumnTitle>Nos services</ColumnTitle>
            <ul className="mt-4 space-y-2.5">
              {SERVICES.map((item) => (
                <li key={item.label} className="flex items-center gap-2">
                  <FooterLink item={item} />
                  {item.soon && (
                    <span className="rounded-full border border-sand/40 bg-sand-soft px-1.5 py-px text-[0.625rem] font-semibold uppercase tracking-wide text-sand-deep">
                      Bientôt
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          {/* Contact + réseaux */}
          <div>
            <ColumnTitle>Contact</ColumnTitle>
            <ul className="mt-4 space-y-3 text-sm text-muted">
              <li>
                <a
                  href="tel:+213555000000"
                  className="flex items-start gap-2.5 transition hover:text-ink"
                >
                  <Phone
                    size={15}
                    className="mt-0.5 shrink-0 text-sand-deep"
                    aria-hidden="true"
                  />
                  +213 555 00 00 00
                </a>
              </li>
              <li>
                <a
                  href="mailto:contact@dzcowork.dz"
                  className="flex items-start gap-2.5 transition hover:text-ink"
                >
                  <Mail
                    size={15}
                    className="mt-0.5 shrink-0 text-sand-deep"
                    aria-hidden="true"
                  />
                  contact@dzcowork.dz
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin
                  size={15}
                  className="mt-0.5 shrink-0 text-sand-deep"
                  aria-hidden="true"
                />
                12, rue Didouche Mourad — Alger 16000, Algérie
              </li>
            </ul>

            <ul className="mt-5 flex flex-wrap gap-2.5">
              {SOCIALS.map(({ label, Glyph }) => (
                <li key={label}>
                  <button
                    type="button"
                    aria-label={label}
                    title={`${label} — à venir`}
                    onClick={() => show(`Profil ${label} : à venir.`, "info")}
                    className="flex size-9 items-center justify-center rounded-full bg-ink text-white transition hover:bg-ink-soft"
                  >
                    <Glyph />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Barre inférieure */}
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[var(--dz-container)] flex-wrap items-center justify-between gap-3 px-5 py-5 text-xs text-muted">
          <p>
            © {new Date().getFullYear()} DZ‑Cowork. Tous droits réservés — Fait
            en Algérie.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <FooterLink item={{ label: "FAQ" }} />
            <FooterLink item={{ label: "Confidentialité" }} />
            <FooterLink item={{ label: "Conditions" }} />
            <span className="inline-flex items-center gap-1.5 text-subtle">
              <Send size={12} aria-hidden="true" />
              Made in DZ
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
