import { RotateCcw, Search } from "lucide-react";
import Button from "../ui/Button";
import Card from "../ui/Card";
import Input from "../ui/Input";
import Select from "../ui/Select";
import { STATUTS_RESERVATION } from "./reservationUtils";

export default function ReservationFilters({
  filters,
  onChange,
  onReset,
  salles,
  actifs,
}) {
  function setChamp(nom, valeur) {
    onChange({ ...filters, [nom]: valeur });
  }

  return (
    <Card className="mb-6">
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end">
        <Input
          label="Rechercher"
          type="search"
          icon={Search}
          value={filters.recherche}
          onChange={(event) => setChamp("recherche", event.target.value)}
          placeholder="Salle, client, e-mail…"
        />
        <Select
          label="Statut"
          value={filters.statut}
          onChange={(event) => setChamp("statut", event.target.value)}
        >
          {STATUTS_RESERVATION.map((statut) => (
            <option key={statut.value || "tous"} value={statut.value}>
              {statut.label}
            </option>
          ))}
        </Select>
        <Select
          label="Salle"
          value={filters.salle}
          onChange={(event) => setChamp("salle", event.target.value)}
        >
          <option value="">Toutes les salles</option>
          {salles.map((salle) => (
            <option key={salle.id} value={salle.id}>
              {salle.nom}
            </option>
          ))}
        </Select>
        <Button
          variant="secondary"
          onClick={onReset}
          disabled={!actifs}
          className="md:mb-0"
        >
          <RotateCcw size={15} aria-hidden="true" />
          Réinitialiser
        </Button>
      </div>
    </Card>
  );
}
