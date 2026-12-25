import { Building2, Image as ImageIcon, Loader2, Plus } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getErrorKind } from "../../api/errors";
import { deleteSalle, listMesSalles, updateSalle } from "../../api/salles";
import {
  getSalleErrorMessage,
  getSalleFormErrorMessage,
} from "../../api/salleErrors";
import SalleFormModal from "../../components/salles/SalleFormModal";
import SalleImagesModal from "../../components/salles/SalleImagesModal";
import { SallesGridSkeleton } from "../../components/salles/SalleSkeleton";
import {
  formatLocalisation,
  formatTarifHoraire,
  getImagePrincipale,
} from "../../components/salles/salleUtils";
import Alert from "../../components/ui/Alert";
import Button, { ButtonLink } from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import ErrorBanner from "../../components/ui/ErrorBanner";
import Modal from "../../components/ui/Modal";
import PageHeader from "../../components/ui/PageHeader";
import RoomCard from "../../components/ui/RoomCard";
import { useToast } from "../../components/ui/toast-context";

function toRoom(salle) {
  return {
    id: salle.id,
    nom: salle.nom,
    description: salle.description,
    capacite: salle.capacite,
    ville: formatLocalisation(salle),
    tarif: formatTarifHoraire(salle.tarif_horaire),
    image: getImagePrincipale(salle)?.url,
    equipements: (salle.equipements ?? []).map((equipement) => equipement.nom),
    statut: salle.est_active ? "ouverte" : "fermee",
  };
}

/** Page « Mes salles » (US-10) : CRUD complet et gestion des photos. */
export default function GestionSallesPage() {
  const { show } = useToast();
  const [salles, setSalles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [retryKey, setRetryKey] = useState(0);

  const [formState, setFormState] = useState(null);
  const [imagesSalle, setImagesSalle] = useState(null);
  const [photoShortcut, setPhotoShortcut] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletePending, setDeletePending] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [actionErrorMsg, setActionErrorMsg] = useState(null);
  const lastActionRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    listMesSalles({ signal: controller.signal })
      .then((items) => {
        if (active) setSalles(items);
      })
      .catch((error) => {
        if (active && !controller.signal.aborted) setLoadError(error);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [retryKey]);

  function retryLoad() {
    setLoadError(null);
    // Ne remplace la grille par un squelette que lors du tout premier chargement.
    if (salles.length === 0) setLoading(true);
    setRetryKey((current) => current + 1);
  }

  /** Actualise sans jamais masquer les cartes ni afficher le squelette. */
  const refreshSalles = useCallback(async () => {
    try {
      const items = await listMesSalles();
      setSalles(items);
      setLoadError(null);
    } catch (error) {
      show("Impossible d'actualiser la liste des salles.", "warning");
      if (getErrorKind(error) === "unauthorized") {
        show(getSalleErrorMessage(error, "salle"), "error");
      }
    }
  }, [show]);

  const handleNotFound = useCallback(() => {
    refreshSalles();
    show(
      "Cette salle ou cette image n'existe plus. La liste a été actualisée.",
      "warning"
    );
  }, [refreshSalles, show]);

  const handleImagesChange = useCallback((salleId, images) => {
    setSalles((current) =>
      current.map((item) => (item.id === salleId ? { ...item, images } : item))
    );
  }, []);

  function handleFormSaved(saved, isCreation) {
    setSalles((current) => {
      const next = isCreation
        ? [saved, ...current]
        : current.map((item) => (item.id === saved.id ? saved : item));
      return [...next].sort((a, b) =>
        String(a.nom).localeCompare(String(b.nom), "fr")
      );
    });
    setFormState(null);
    setActionError(null);
    setPhotoShortcut(isCreation ? saved : null);
    show(
      isCreation ? "Salle créée avec succès." : "Salle mise à jour.",
      "success"
    );
  }

  async function handleToggleActive(salle) {
    if (busyId) return;
    const action = () => handleToggleActive(salle);
    lastActionRef.current = action;
    setBusyId(salle.id);
    setActionError(null);

    try {
      const updated = await updateSalle(salle.id, {
        est_active: !salle.est_active,
      });
      setSalles((current) =>
        current.map((item) =>
          item.id === salle.id
            ? { ...updated, images: updated.images ?? item.images }
            : item
        )
      );
      show(
        updated.est_active
          ? "Salle publiée dans le catalogue."
          : "Salle masquée du catalogue.",
        "success"
      );
    } catch (error) {
      setActionError(error);
      setActionErrorMsg(
        getSalleFormErrorMessage(error, "salle") ??
          getSalleErrorMessage(error, "salle")
      );
      show(getSalleErrorMessage(error, "salle"), "error");
      if (getErrorKind(error) === "not-found") handleNotFound();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget || deletePending) return;
    const cible = deleteTarget;
    lastActionRef.current = handleDelete;
    setDeletePending(true);
    setDeleteError(null);

    try {
      await deleteSalle(cible.id);
      setSalles((current) => current.filter((item) => item.id !== cible.id));
      setDeleteTarget(null);
      if (photoShortcut?.id === cible.id) setPhotoShortcut(null);
      show("Salle supprimée définitivement.", "success");
    } catch (error) {
      setDeleteError(error);
      if (getErrorKind(error) === "not-found") {
        setDeleteTarget(null);
        handleNotFound();
      }
    } finally {
      setDeletePending(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Gestion"
        title="Mes salles"
        description="Créez, modifiez et publiez vos salles — capacité, équipements, tarifs et photos."
        breadcrumbs={
          <>
            <Link to="/gestion" className="hover:text-ink">
              Espace gestionnaire
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-ink">Salles</span>
          </>
        }
        actions={
          <Button onClick={() => setFormState({ mode: "create" })}>
            <Plus size={15} aria-hidden="true" />
            Nouvelle salle
          </Button>
        }
      />

      <div className="space-y-5">
        {photoShortcut && (
          <Alert
            variant="success"
            onClose={() => setPhotoShortcut(null)}
            className="flex-wrap items-center justify-between gap-3"
          >
            <span>
              La salle <strong>{photoShortcut.nom}</strong> a été créée. Ajoutez
              maintenant ses photos depuis votre appareil.
            </span>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setImagesSalle(photoShortcut);
                setPhotoShortcut(null);
              }}
            >
              <ImageIcon size={14} aria-hidden="true" />
              Ajouter des photos
            </Button>
          </Alert>
        )}

        {actionError && (
          <ErrorBanner
            error={actionError}
            message={actionErrorMsg}
            onRetry={
              getErrorKind(actionError) === "forbidden"
                ? undefined
                : () => lastActionRef.current?.()
            }
          />
        )}

        {loading && salles.length === 0 ? (
          <SallesGridSkeleton count={3} showHeader={false} />
        ) : loadError ? (
          <ErrorBanner
            error={loadError}
            onRetry={
              getErrorKind(loadError) === "forbidden" ? undefined : retryLoad
            }
          />
        ) : salles.length === 0 ? (
          <Card className="flex flex-col items-center px-6 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-card border border-line bg-canvas-soft text-ink">
              <Building2 size={20} aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-base font-semibold text-ink">
              Aucune salle pour le moment
            </h2>
            <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">
              Créez votre première salle pour la publier dans le catalogue et
              ajouter ses photos.
            </p>
            <Button
              className="mt-6"
              onClick={() => setFormState({ mode: "create" })}
            >
              <Plus size={15} aria-hidden="true" />
              Nouvelle salle
            </Button>
            <Link to="/gestion" className="mt-4">
              <Button variant="secondary">
                Retour à l'espace gestionnaire
              </Button>
            </Link>
          </Card>
        ) : (
          <section aria-label="Mes salles">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {salles.map((salle) => {
                const photoCount = (salle.images ?? []).length;
                return (
                  <RoomCardWithActions
                    key={salle.id}
                    salle={salle}
                    photoCount={photoCount}
                    busy={busyId === salle.id}
                    toggleDisabled={Boolean(busyId)}
                    onEdit={() => setFormState({ mode: "edit", salle })}
                    onPhotos={() => setImagesSalle(salle)}
                    onToggleActive={() => handleToggleActive(salle)}
                    onDelete={() => setDeleteTarget(salle)}
                  />
                );
              })}
            </div>
          </section>
        )}
      </div>

      {formState && (
        <SalleFormModal
          key={formState.mode === "edit" ? formState.salle.id : "creation"}
          salle={formState.mode === "edit" ? formState.salle : null}
          onClose={() => setFormState(null)}
          onSaved={handleFormSaved}
          onNotFound={handleNotFound}
        />
      )}

      {imagesSalle && (
        <SalleImagesModal
          key={imagesSalle.id}
          salle={imagesSalle}
          onClose={() => setImagesSalle(null)}
          onImagesChange={handleImagesChange}
          onNotFound={handleNotFound}
        />
      )}

      {deleteTarget && (
        <Modal
          title="Supprimer cette salle ?"
          description={`« ${deleteTarget.nom} » et ses photos seront supprimés définitivement.`}
          size="sm"
          blocking={deletePending}
          onClose={() => !deletePending && setDeleteTarget(null)}
          footer={
            <>
              <Button
                variant="secondary"
                disabled={deletePending}
                onClick={() => setDeleteTarget(null)}
              >
                Annuler
              </Button>
              <Button
                variant="danger"
                disabled={deletePending}
                onClick={handleDelete}
              >
                {deletePending && (
                  <Loader2
                    size={15}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                )}
                Supprimer définitivement
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            {deleteError && (
              <ErrorBanner
                error={deleteError}
                message={
                  getSalleFormErrorMessage(deleteError, "salle") ??
                  getSalleErrorMessage(deleteError, "salle")
                }
                onRetry={
                  getErrorKind(deleteError) === "forbidden"
                    ? undefined
                    : handleDelete
                }
              />
            )}
            <p className="text-sm leading-relaxed text-muted">
              Cette action est irréversible. La salle disparaîtra du catalogue
              public et de vos salles.
            </p>
          </div>
        </Modal>
      )}
    </div>
  );
}

function RoomCardWithActions({
  salle,
  photoCount,
  busy,
  toggleDisabled,
  onEdit,
  onPhotos,
  onToggleActive,
  onDelete,
}) {
  return (
    <RoomCard
      room={toRoom(salle)}
      className="h-full"
      aria-busy={busy}
      footer={
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={onEdit}>
            Modifier
          </Button>
          <Button size="sm" variant="sand" onClick={onPhotos}>
            <ImageIcon size={13} aria-hidden="true" />
            Photos{photoCount > 0 ? ` (${photoCount})` : ""}
          </Button>
          <Button
            size="sm"
            variant={salle.est_active ? "secondary" : "primary"}
            disabled={toggleDisabled}
            onClick={onToggleActive}
          >
            {busy && (
              <Loader2 size={13} className="animate-spin" aria-hidden="true" />
            )}
            {salle.est_active ? "Masquer" : "Publier"}
          </Button>
          <ButtonLink to={`/salles/${salle.id}`} size="sm" variant="ghost">
            Voir
          </ButtonLink>
          <Button size="sm" variant="danger" onClick={onDelete}>
            Supprimer
          </Button>
        </div>
      }
    />
  );
}
