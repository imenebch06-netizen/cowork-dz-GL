import {
  Image as ImageIcon,
  Loader2,
  Star,
  UploadCloud,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getErrorKind } from "../../api/errors";
import {
  deleteSalleImage,
  listSalleImages,
  updateSalleImage,
  uploadSalleImage,
} from "../../api/salles";
import {
  getImageUploadErrorMessage,
  getSalleErrorMessage,
  getSalleFieldErrors,
  getSalleFormErrorMessage,
} from "../../api/salleErrors";
import Alert from "../ui/Alert";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import Card from "../ui/Card";
import ErrorBanner from "../ui/ErrorBanner";
import Input from "../ui/Input";
import Modal from "../ui/Modal";
import Spinner from "../ui/Spinner";
import { useToast } from "../ui/toast-context";
import SalleImage from "./SalleImage";
import { ACCEPT_IMAGE, trierImages, validerFichierImage } from "./salleUtils";

const FORM_DEFAULTS = {
  legende: "",
  ordre: "0",
  est_principale: false,
};

function valeursEdition(image) {
  return {
    legende: image.legende ?? "",
    ordre: String(image.ordre ?? 0),
    est_principale: false,
  };
}

function validerEdition(form) {
  const errors = {};
  if (form.legende.length > 120) {
    errors.legende = "120 caractères maximum.";
  }
  if (!/^\d+$/.test(form.ordre.trim()) || Number(form.ordre) > 32767) {
    errors.ordre = "Saisissez un ordre entier supérieur ou égal à 0.";
  }
  if (Object.keys(errors).length > 0) return { errors, payload: null };
  return {
    errors: {},
    payload: {
      legende: form.legende.trim(),
      ordre: Number(form.ordre),
    },
  };
}

function formaterTaille(taille) {
  if (taille == null) return "";
  if (taille < 1024 * 1024)
    return `${Math.max(1, Math.round(taille / 1024))} Ko`;
  return `${(taille / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo`;
}

/**
 * Gestion des photos d'une salle par envoi de fichiers vers Cloudinary (US-10).
 * Contrainte `uniq_salle_image_principale` respectée : côté serveur pour
 * l'upload atomique, par bascule séquentielle pour le bouton de la galerie.
 */
export default function SalleImagesModal({
  salle,
  onClose,
  onImagesChange,
  onNotFound,
}) {
  const { show } = useToast();

  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [retryKey, setRetryKey] = useState(0);

  const [form, setForm] = useState({ ...FORM_DEFAULTS });
  const [editingId, setEditingId] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const lastSubmitRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const previewUrlRef = useRef(null);
  const fileInputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const [fileError, setFileError] = useState(null);

  const [actionError, setActionError] = useState(null);
  const [actionErrorMsg, setActionErrorMsg] = useState(null);
  const [actionPendingId, setActionPendingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const lastActionRef = useRef(null);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    listSalleImages(salle.id, { signal: controller.signal })
      .then((items) => {
        if (!active) return;
        setImages(items);
        onImagesChange?.(salle.id, items);
      })
      .catch((error) => {
        if (!active || controller.signal.aborted) return;
        if (getErrorKind(error) === "not-found") {
          onNotFound?.();
        }
        setLoadError(error);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [salle.id, retryKey, onImagesChange, onNotFound]);

  function retryLoad() {
    setLoading(true);
    setLoadError(null);
    setRetryKey((current) => current + 1);
  }

  /** `silencieux` évite un second bandeau lorsque l'action a déjà son erreur. */
  async function recharger(silencieux = false) {
    try {
      const items = await listSalleImages(salle.id);
      setImages(items);
      onImagesChange?.(salle.id, items);
      return items;
    } catch (error) {
      if (getErrorKind(error) === "not-found") {
        setImages([]);
        onImagesChange?.(salle.id, []);
        onNotFound?.();
      }
      if (!silencieux) {
        setActionError(error);
        setActionErrorMsg(getSalleErrorMessage(error, "image"));
      }
      return null;
    }
  }

  /** Désactive l'éventuelle image principale puis promeut `cibleId`. */
  async function promouvoirPrincipale(cibleId, champsSupplémentaires = {}) {
    const principaleActuelle = images.find((image) => image.est_principale);
    if (principaleActuelle && principaleActuelle.id !== cibleId) {
      await updateSalleImage(salle.id, principaleActuelle.id, {
        est_principale: false,
      });
    }
    return updateSalleImage(salle.id, cibleId, {
      ...champsSupplémentaires,
      est_principale: true,
    });
  }

  function nettoyerApercu() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreviewUrl(null);
  }

  function selectionnerFichier(file) {
    const erreur = validerFichierImage(file);
    nettoyerApercu();
    if (erreur) {
      setSelectedFile(null);
      setFileError(erreur);
      return;
    }
    setSelectedFile(file);
    setFileError(null);
    setSubmitError(null);
    setFormError(null);
    const url = URL.createObjectURL(file);
    previewUrlRef.current = url;
    setPreviewUrl(url);
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) selectionnerFichier(file);
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragOver(false);
    if (submitting) return;
    const file = event.dataTransfer?.files?.[0];
    if (file) selectionnerFichier(file);
  }

  function resetForm() {
    setForm({ ...FORM_DEFAULTS });
    setEditingId(null);
    setFieldErrors({});
    setSubmitError(null);
    setFormError(null);
    setSelectedFile(null);
    setFileError(null);
    nettoyerApercu();
  }

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  }

  function startEdit(image) {
    resetForm();
    setEditingId(image.id);
    setForm(valeursEdition(image));
    setActionError(null);
  }

  async function envoyerPhoto() {
    if (submittingRef.current) return;
    const erreurLocale = validerFichierImage(selectedFile);
    if (erreurLocale) {
      setFileError(erreurLocale);
      return;
    }

    submittingRef.current = true;
    lastSubmitRef.current = envoyerPhoto;
    setSubmitting(true);
    setSubmitError(null);
    setFormError(null);
    setFieldErrors({});
    setFileError(null);

    const formData = new FormData();
    formData.append("image", selectedFile);
    formData.append("legende", form.legende.trim());
    formData.append("est_principale", String(form.est_principale));

    try {
      await uploadSalleImage(salle.id, formData);
      const items = await recharger(true);
      if (items) {
        resetForm();
        show("Photo envoyée.", "success");
      }
    } catch (error) {
      setSubmitError(error);
      setFieldErrors(getSalleFieldErrors(error));
      setFormError(getImageUploadErrorMessage(error));
      await recharger(true);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  async function enregistrerEdition(payload) {
    if (submittingRef.current) return;
    submittingRef.current = true;
    lastSubmitRef.current = () => enregistrerEdition(payload);
    setSubmitting(true);
    setSubmitError(null);
    setFormError(null);
    setFieldErrors({});

    try {
      await updateSalleImage(salle.id, editingId, payload);
      const items = await recharger(true);
      if (items) {
        resetForm();
        show("Image mise à jour.", "success");
      }
    } catch (error) {
      setSubmitError(error);
      setFieldErrors(getSalleFieldErrors(error));
      setFormError(
        getSalleFormErrorMessage(error, "image") ??
          getSalleErrorMessage(error, "image")
      );
      await recharger(true);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (editingId) {
      const { errors, payload } = validerEdition(form);
      if (payload) {
        enregistrerEdition(payload);
      } else {
        setFieldErrors(errors);
        setSubmitError(null);
        setFormError(null);
      }
      return;
    }
    envoyerPhoto();
  }

  async function definirPrincipale(image) {
    if (actionPendingId) return;
    lastActionRef.current = () => definirPrincipale(image);
    setActionPendingId(image.id);
    setActionError(null);
    setActionErrorMsg(null);

    try {
      await promouvoirPrincipale(image.id);
      const items = await recharger(true);
      if (items) show("Image principale mise à jour.", "success");
    } catch (error) {
      setActionError(error);
      setActionErrorMsg(
        getSalleFormErrorMessage(error, "image") ??
          getSalleErrorMessage(error, "image")
      );
      await recharger(true);
    } finally {
      setActionPendingId(null);
    }
  }

  async function supprimer(image) {
    if (actionPendingId) return;
    lastActionRef.current = () => supprimer(image);
    setActionPendingId(image.id);
    setActionError(null);
    setActionErrorMsg(null);

    try {
      await deleteSalleImage(salle.id, image.id);
      setConfirmDeleteId(null);
      if (editingId === image.id) resetForm();
      const items = await recharger(true);
      if (items) show("Image supprimée.", "success");
    } catch (error) {
      setActionError(error);
      setActionErrorMsg(
        getSalleFormErrorMessage(error, "image") ??
          getSalleErrorMessage(error, "image")
      );
      await recharger(true);
    } finally {
      setActionPendingId(null);
    }
  }

  const triees = trierImages(images);

  return (
    <Modal
      title={`Photos de « ${salle.nom} »`}
      description="Envoyez une photo depuis votre appareil, définissez l'image principale et ajustez l'ordre d'affichage."
      onClose={onClose}
      blocking={submitting || Boolean(actionPendingId)}
      size="xl"
      footer={
        <Button
          variant="secondary"
          onClick={onClose}
          disabled={submitting || Boolean(actionPendingId)}
        >
          Fermer
        </Button>
      }
    >
      <div className="space-y-6">
        {loadError && (
          <ErrorBanner
            error={loadError}
            onRetry={
              getErrorKind(loadError) === "forbidden" ? undefined : retryLoad
            }
          />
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

        <section aria-label="Photos existantes">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-semibold text-ink">
              Photos existantes ({triees.length})
            </h3>
            <button
              type="button"
              onClick={retryLoad}
              disabled={loading}
              className="text-xs font-semibold text-ink underline underline-offset-2"
            >
              Actualiser
            </button>
          </div>

          {loading ? (
            <Spinner label="Chargement des photos…" />
          ) : triees.length === 0 ? (
            <Card className="flex flex-col items-center px-6 py-8 text-center">
              <span className="flex size-11 items-center justify-center rounded-card border border-line bg-canvas-soft text-ink">
                <ImageIcon size={18} aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-medium text-ink">
                Aucune photo pour cette salle
              </p>
              <p className="mt-1 text-xs text-muted">
                Envoyez une première image via le formulaire ci-dessous.
              </p>
            </Card>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {triees.map((image, index) => {
                const enCours = actionPendingId === image.id;
                const confirmation = confirmDeleteId === image.id;
                return (
                  <li key={image.id}>
                    <Card padded={false} className="overflow-hidden">
                      <SalleImage
                        src={image.url}
                        alt={
                          image.legende || `Photo ${index + 1} de ${salle.nom}`
                        }
                        label={`Photo ${index + 1}`}
                        className="aspect-[16/10]"
                      />
                      <div className="space-y-3 p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          {image.est_principale && (
                            <Badge variant="ink">
                              <Star size={11} aria-hidden="true" />
                              Principale
                            </Badge>
                          )}
                          <Badge variant="neutral">Ordre {image.ordre}</Badge>
                        </div>
                        {image.legende && (
                          <p
                            className="truncate text-sm text-body"
                            title={image.legende}
                          >
                            {image.legende}
                          </p>
                        )}
                        <p
                          className="truncate text-xs text-subtle"
                          title={image.url}
                        >
                          {image.url}
                        </p>

                        {confirmation ? (
                          <div className="space-y-2 rounded-control border border-danger/25 bg-danger-soft/60 p-2.5">
                            <p className="text-xs font-medium text-danger">
                              Supprimer définitivement cette photo ?
                            </p>
                            <div className="flex flex-wrap gap-2">
                              <Button
                                size="sm"
                                variant="danger"
                                disabled={Boolean(actionPendingId)}
                                onClick={() => supprimer(image)}
                              >
                                {enCours && (
                                  <Loader2
                                    size={13}
                                    className="animate-spin"
                                    aria-hidden="true"
                                  />
                                )}
                                Confirmer
                              </Button>
                              <Button
                                size="sm"
                                variant="secondary"
                                disabled={Boolean(actionPendingId)}
                                onClick={() => setConfirmDeleteId(null)}
                              >
                                Annuler
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-2 border-t border-line pt-3">
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={Boolean(actionPendingId) || submitting}
                              onClick={() => startEdit(image)}
                            >
                              Modifier
                            </Button>
                            {!image.est_principale && (
                              <Button
                                size="sm"
                                variant="sand"
                                disabled={
                                  Boolean(actionPendingId) || submitting
                                }
                                onClick={() => definirPrincipale(image)}
                              >
                                {enCours && (
                                  <Loader2
                                    size={13}
                                    className="animate-spin"
                                    aria-hidden="true"
                                  />
                                )}
                                Définir comme principale
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="danger"
                              disabled={Boolean(actionPendingId) || submitting}
                              onClick={() => setConfirmDeleteId(image.id)}
                            >
                              Supprimer
                            </Button>
                          </div>
                        )}
                      </div>
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section
          aria-label={editingId ? "Modifier l'image" : "Envoyer une photo"}
          className="rounded-panel border border-line bg-canvas-soft/50 p-5"
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-semibold text-ink">
              {editingId ? "Modifier l'image" : "Envoyer une photo"}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-ink underline underline-offset-2"
              >
                Annuler la modification
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {submitError && formError && (
              <ErrorBanner
                error={submitError}
                message={formError}
                onRetry={
                  getErrorKind(submitError) === "validation" &&
                  !fieldErrors.image
                    ? undefined
                    : () => lastSubmitRef.current?.()
                }
              />
            )}

            <div className="grid gap-5 sm:grid-cols-[1.5fr_1fr]">
              <div className="space-y-4">
                {editingId ? (
                  <>
                    <Input
                      label="Légende"
                      value={form.legende}
                      onChange={(event) =>
                        setField("legende", event.target.value)
                      }
                      error={fieldErrors.legende}
                      maxLength={120}
                      placeholder="Ex. Vue principale de la salle"
                    />
                    <Input
                      label="Ordre"
                      type="number"
                      min="0"
                      step="1"
                      value={form.ordre}
                      onChange={(event) =>
                        setField("ordre", event.target.value)
                      }
                      error={fieldErrors.ordre}
                    />
                  </>
                ) : (
                  <>
                    <div>
                      <p className="mb-1.5 text-sm font-medium text-body">
                        Fichier image *
                      </p>
                      <div
                        onDragOver={(event) => {
                          event.preventDefault();
                          if (!submitting) setDragOver(true);
                        }}
                        onDragLeave={(event) => {
                          event.preventDefault();
                          setDragOver(false);
                        }}
                        onDrop={handleDrop}
                        className={`rounded-panel border-2 border-dashed p-4 transition ${
                          dragOver
                            ? "border-ink bg-canvas-soft"
                            : "border-line bg-canvas-soft/40"
                        }`}
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept={ACCEPT_IMAGE}
                          className="sr-only"
                          onChange={handleFileChange}
                          disabled={submitting}
                          aria-label="Choisir une image JPEG, PNG ou WEBP"
                        />
                        {previewUrl ? (
                          <div className="space-y-3">
                            <SalleImage
                              src={previewUrl}
                              alt="Aperçu de la photo sélectionnée"
                              label="Aperçu"
                              className="mx-auto aspect-[16/10] max-w-sm rounded-card border border-line"
                            />
                            <div className="flex flex-wrap items-center justify-center gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                disabled={submitting}
                                onClick={() => fileInputRef.current?.click()}
                              >
                                Changer de photo
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="sand"
                                disabled={submitting}
                                onClick={() => {
                                  resetForm();
                                  setSubmitError(null);
                                  setFormError(null);
                                }}
                              >
                                <X size={13} aria-hidden="true" />
                                Retirer
                              </Button>
                            </div>
                            <p className="text-center text-xs text-muted">
                              {selectedFile?.name} ·{" "}
                              {formaterTaille(selectedFile?.size)}
                            </p>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => fileInputRef.current?.click()}
                            className="flex w-full flex-col items-center gap-2 py-3 text-center"
                          >
                            <span className="flex size-11 items-center justify-center rounded-card border border-line bg-surface text-ink">
                              <UploadCloud size={20} aria-hidden="true" />
                            </span>
                            <span className="text-sm font-medium text-ink">
                              Glissez une photo ici ou cliquez pour parcourir
                            </span>
                            <span className="text-xs text-muted">
                              JPEG, PNG ou WEBP · 5 Mo maximum
                            </span>
                          </button>
                        )}
                      </div>
                      {(fileError || fieldErrors.image) && (
                        <div className="mt-2">
                          <Alert variant="error">
                            {fileError || fieldErrors.image}
                          </Alert>
                        </div>
                      )}
                    </div>
                    <Input
                      label="Légende (facultatif)"
                      value={form.legende}
                      onChange={(event) =>
                        setField("legende", event.target.value)
                      }
                      error={fieldErrors.legende}
                      maxLength={120}
                      placeholder="Ex. Vue principale de la salle"
                    />
                    <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-body">
                      <input
                        type="checkbox"
                        checked={form.est_principale}
                        onChange={(event) =>
                          setField("est_principale", event.target.checked)
                        }
                        className="size-4 rounded-control border-line accent-ink"
                      />
                      Définir comme image principale
                    </label>
                  </>
                )}

                <Button type="submit" disabled={submitting}>
                  {submitting && (
                    <Loader2
                      size={15}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                  )}
                  {editingId
                    ? "Enregistrer les modifications"
                    : "Envoyer la photo"}
                </Button>
                {(fieldErrors.est_principale ||
                  fieldErrors.non_field_errors) && (
                  <Alert variant="error">
                    {fieldErrors.est_principale || fieldErrors.non_field_errors}
                  </Alert>
                )}
              </div>

              <div>
                <p className="mb-1.5 text-sm font-medium text-body">
                  {editingId ? "Photo actuelle" : "Aperçu avant envoi"}
                </p>
                <SalleImage
                  src={
                    editingId
                      ? (images.find((image) => image.id === editingId)?.url ??
                        null)
                      : previewUrl
                  }
                  alt={
                    editingId
                      ? "Photo en cours de modification"
                      : "Aperçu de la photo sélectionnée"
                  }
                  label="Aperçu"
                  className="aspect-[16/10] rounded-card border border-line"
                />
                {!editingId && !previewUrl && (
                  <p className="mt-1.5 text-xs text-muted">
                    Choisissez un fichier pour voir l&apos;aperçu avant envoi.
                  </p>
                )}
              </div>
            </div>
          </form>
        </section>
      </div>
    </Modal>
  );
}
