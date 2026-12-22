import {
  Building2,
  CalendarCheck,
  ClipboardList,
  FileText,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { fetchAdministrationStats } from "../../api/administration";
import {
  approuverDemande,
  fetchDemandes,
  refuserDemande,
} from "../../api/demandes";
import { getApiErrorMessage } from "../../api/errors";
import Alert from "../../components/ui/Alert";
import Badge from "../../components/ui/Badge";
import Button, { ButtonLink } from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import PageHeader from "../../components/ui/PageHeader";
import Spinner from "../../components/ui/Spinner";
import StatCard from "../../components/ui/StatCard";
import { useToast } from "../../components/ui/toast-context";

function formatDateTime(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("fr-DZ", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function AdministrationPage() {
  const { show } = useToast();
  const [stats, setStats] = useState(null);
  const [demandes, setDemandes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [refusTarget, setRefusTarget] = useState(null);
  const [motif, setMotif] = useState("");
  const [actionPending, setActionPending] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function charger() {
      try {
        const [statsData, demandesData] = await Promise.all([
          fetchAdministrationStats(),
          fetchDemandes({ statut: "EN_ATTENTE" }),
        ]);
        if (!cancelled) {
          setStats(statsData);
          setDemandes(demandesData);
          setError(null);
        }
      } catch (requestError) {
        if (!cancelled) setError(getApiErrorMessage(requestError));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    charger();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function recharger() {
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  async function handleApprouver(demande) {
    setActionPending(demande.id);
    try {
      await approuverDemande(demande.id);
      show(`Demande de ${demande.utilisateur.email} approuvée.`, "success");
      recharger();
    } catch (requestError) {
      show(getApiErrorMessage(requestError), "error");
    } finally {
      setActionPending(null);
    }
  }

  async function handleRefuser(demande) {
    if (!motif.trim()) return;
    setActionPending(demande.id);
    try {
      await refuserDemande(demande.id, motif.trim());
      show(`Demande de ${demande.utilisateur.email} refusée.`, "success");
      setRefusTarget(null);
      setMotif("");
      recharger();
    } catch (requestError) {
      show(getApiErrorMessage(requestError), "error");
    } finally {
      setActionPending(null);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Vue d'ensemble"
        description="Pilotez les comptes, les demandes de gestionnaire et l'activité des services de la plateforme."
        actions={
          <ButtonLink to="/administration/utilisateurs">
            <Users size={15} aria-hidden="true" />
            Gérer les utilisateurs
          </ButtonLink>
        }
      />

      {loading && <Spinner label="Chargement du tableau de bord…" />}

      {!loading && error && (
        <Alert variant="error" title="Impossible de charger le tableau de bord">
          {error}
          <button
            type="button"
            onClick={recharger}
            className="mt-2 block font-semibold underline underline-offset-4"
          >
            Réessayer
          </button>
        </Alert>
      )}

      {!loading && !error && stats && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Utilisateurs"
              value={stats.utilisateurs.total}
              hint={`${stats.utilisateurs.etudiants} étudiants · ${stats.utilisateurs.gestionnaires} gestionnaires · ${stats.utilisateurs.admins} admins`}
              icon={Users}
            />
            <StatCard
              label="Salles"
              value={stats.salles.total}
              hint={`${stats.salles.actives} actives · ${stats.salles.inactives} inactives`}
              icon={Building2}
            />
            <StatCard
              label="Réservations"
              value={stats.reservations.total}
              hint={`${stats.reservations.a_venir} à venir · ${stats.reservations.en_cours} en cours`}
              icon={CalendarCheck}
            />
            <StatCard
              label="Demandes en attente"
              value={stats.demandes_gestionnaire.en_attente}
              hint={`${stats.demandes_gestionnaire.approuvees} approuvées · ${stats.demandes_gestionnaire.refusees} refusées`}
              icon={ClipboardList}
            />
          </div>

          <Card className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-base font-semibold text-ink">
                  <ShieldCheck size={16} aria-hidden="true" />
                  Demandes de gestionnaire en attente
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Vérifiez le registre de commerce avant d'approuver un compte.
                </p>
              </div>
              <Badge variant={demandes.length > 0 ? "warning" : "neutral"}>
                {demandes.length} en attente
              </Badge>
            </div>

            {demandes.length === 0 ? (
              <p className="mt-5 rounded-control border border-dashed border-line bg-canvas-soft px-4 py-6 text-center text-sm text-muted">
                Aucune demande en attente.
              </p>
            ) : (
              <ul className="mt-5 divide-y divide-line">
                {demandes.map((demande) => (
                  <li key={demande.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-ink">
                          {demande.utilisateur.prenom} {demande.utilisateur.nom}
                        </p>
                        <p className="text-xs text-muted">
                          {demande.utilisateur.email} · demandé le{" "}
                          {formatDateTime(demande.date_demande)}
                        </p>
                        <a
                          href={demande.registre_commerce}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-ink underline decoration-sand decoration-2 underline-offset-4"
                        >
                          <FileText size={13} aria-hidden="true" />
                          Consulter le registre de commerce
                        </a>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          size="sm"
                          disabled={actionPending === demande.id}
                          onClick={() => handleApprouver(demande)}
                        >
                          Approuver
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={actionPending === demande.id}
                          onClick={() => {
                            setRefusTarget(
                              refusTarget === demande.id ? null : demande.id
                            );
                            setMotif("");
                          }}
                        >
                          Refuser
                        </Button>
                      </div>
                    </div>

                    {refusTarget === demande.id && (
                      <div className="mt-3 flex flex-wrap items-end gap-2 rounded-control border border-danger/25 bg-danger-soft/40 p-3">
                        <Input
                          label="Motif du refus"
                          className="min-w-56 flex-1"
                          value={motif}
                          onChange={(event) => setMotif(event.target.value)}
                          placeholder="Ex. : registre de commerce illisible"
                        />
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={
                            !motif.trim() || actionPending === demande.id
                          }
                          onClick={() => handleRefuser(demande)}
                        >
                          Confirmer le refus
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
