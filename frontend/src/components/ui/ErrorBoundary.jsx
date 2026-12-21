import { Component } from "react";
import { buttonClasses } from "./button-classes";

/**
 * Limite une erreur de rendu à une page blanche → écran de repli.
 * Monté AVANT BrowserRouter : le repli utilise des liens natifs (<a>),
 * jamais les <Link> de React Router (contexte absent ici).
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error("Erreur d'affichage :", error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="rounded-card border border-line bg-surface p-8 text-center shadow-card">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sand-deep">
            Erreur d'affichage
          </p>
          <h1 className="mt-3 text-2xl font-bold text-ink">
            Une erreur inattendue est survenue
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            La page n'a pas pu être affichée. Rechargez ou revenez à l'accueil —
            si le problème persiste, contactez l'équipe.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a href="/" className={buttonClasses("primary", "md")}>
              Retour à l'accueil
            </a>
            <a href="/login" className={buttonClasses("secondary", "md")}>
              Se connecter
            </a>
          </div>
        </div>
      </div>
    );
  }
}
