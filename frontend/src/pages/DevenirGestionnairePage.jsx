import { ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { createDemande } from "../api/demandes";
import { getApiErrorMessage, getFieldErrors } from "../api/errors";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import FileInput from "../components/ui/FileInput";
import PageHeader from "../components/ui/PageHeader";
import { useToast } from "../components/ui/toast-context";
import { useAuth } from "../context/auth-context";

export default function DevenirGestionnairePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { show } = useToast();

  const [fichier, setFichier] = useState(null);
  const [erreur, setErreur] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [pending, setPending] = useState(false);

  const estEtudiant = user?.role === "ETUDIANT";

  async function handleSubmit(event) {
    event.preventDefault();
    setErreur(null);
    setFieldErrors({});

    if (!fichier) {
      setFieldErrors({
        registre_commerce: "Le registre de commerce est obligatoire.",
      });
      return;
    }

    setPending(true);
    try {
      await createDemande(fichier);
      show(
        "Votre demande a été envoyée. Un administrateur va l'examiner.",
        "success"
      );
      navigate("/mon-espace");
    } catch (requestError) {
      setFieldErrors(getFieldErrors(requestError));
      setErreur(getApiErrorMessage(requestError));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        eyebrow="Mon espace"
        title="Devenir gestionnaire"
        description="Déposez votre registre de commerce : un administrateur vérifie le document avant d'activer votre rôle gestionnaire."
      />

      {!estEtudiant ? (
        <Alert variant="info">
          Votre compte a déjà un rôle supérieur ({user?.role}) : aucune demande
          n'est nécessaire.
        </Alert>
      ) : (
        <Card>
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-ink">
            <ShieldCheck size={16} aria-hidden="true" />
            Ma demande
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            Une seule demande peut être en attente à la fois. Vous serez notifié
            du résultat dans votre espace personnel.
          </p>

          {erreur && (
            <Alert variant="error" className="mt-4">
              {erreur}
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <FileInput
              label="Registre de commerce"
              accept=".pdf,.png,.jpg,.jpeg,.webp"
              hint="PDF, PNG, JPEG ou WEBP — 5 Mo maximum."
              error={fieldErrors.registre_commerce}
              onChange={(event) => setFichier(event.target.files?.[0] ?? null)}
            />

            <div className="flex flex-wrap gap-2 pt-1">
              <Button type="submit" disabled={pending}>
                {pending ? "Envoi…" : "Envoyer ma demande"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate("/mon-espace")}
                disabled={pending}
              >
                Annuler
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
