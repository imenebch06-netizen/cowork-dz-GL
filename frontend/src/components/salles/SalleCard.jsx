import { Link } from "react-router-dom";
import RoomCard from "../ui/RoomCard";
import {
  formatLocalisation,
  formatTarifHoraire,
  getImagePrincipale,
} from "./salleUtils";

/** Carte catalogue : adapte les champs de SalleSerializer aux props de RoomCard. */
export default function SalleCard({ salle }) {
  const image = getImagePrincipale(salle);

  const room = {
    id: salle.id,
    nom: salle.nom,
    description: salle.description,
    capacite: salle.capacite,
    ville: formatLocalisation(salle),
    tarif: formatTarifHoraire(salle.tarif_horaire),
    image: image?.url,
    equipements: (salle.equipements ?? []).map((equipement) => equipement.nom),
    statut: salle.est_active === false ? "fermee" : undefined,
  };

  return (
    <Link
      to={`/salles/${salle.id}`}
      aria-label={`Consulter la salle ${salle.nom}`}
      className="group block h-full rounded-card focus:outline-none focus-visible:ring-2 focus-visible:ring-ink/40"
    >
      <RoomCard room={room} className="h-full" />
    </Link>
  );
}
