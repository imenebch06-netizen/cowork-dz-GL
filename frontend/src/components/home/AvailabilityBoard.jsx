import { ArrowRight, Check } from "lucide-react";
import { useState } from "react";
import ZelligePattern from "./ZelligePattern";
import { EditorialButtonLink } from "./EditorialButton";
import { DEMO_SLOTS, isRoomSlotFree } from "./homeDemoData";

function slotRange(slot) {
  const startHour = Number(slot.slice(0, 2));
  return `${slot} – ${String(startHour + 1).padStart(2, "0")}:00`;
}

function LegendSwatch({ variant }) {
  if (variant === "occupied") {
    return (
      <span
        aria-hidden="true"
        className="inline-block size-3.5 rounded-[4px] border border-warm-line bg-parchment"
        style={{
          backgroundImage:
            "repeating-linear-gradient(135deg, #d8cdbc 0, #d8cdbc 2px, transparent 2px, transparent 5px)",
        }}
      />
    );
  }

  if (variant === "selected") {
    return (
      <span
        aria-hidden="true"
        className="inline-flex size-3.5 items-center justify-center rounded-[4px] bg-forest text-white"
      >
        <Check size={9} strokeWidth={3} />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className="inline-block size-3.5 rounded-[4px] border border-warm-line bg-white"
    />
  );
}

/**
 * Panneau signature « Disponibilités du jour ».
 * Les créneaux sont indicatifs (pas encore d'endpoint de disponibilités
 * publiques) : la mention « Aperçu » reste donc toujours visible.
 */
export default function AvailabilityBoard({ rooms = [] }) {
  const [selection, setSelection] = useState(null);
  const visibleRooms = rooms.slice(0, 4);

  const selectedRoom =
    selection != null ? visibleRooms[selection.roomIndex] : null;
  const selectedSlot =
    selection != null ? DEMO_SLOTS[selection.slotIndex] : null;

  function handleSelect(roomIndex, slotIndex) {
    setSelection((current) => {
      if (
        current?.roomIndex === roomIndex &&
        current?.slotIndex === slotIndex
      ) {
        return null;
      }
      return { roomIndex, slotIndex };
    });
  }

  const reservationPath = selectedRoom?.__demo
    ? "/salles"
    : `/salles/${selectedRoom?.id}`;

  return (
    <section
      aria-labelledby="availability-title"
      className="relative overflow-hidden rounded-t-[2.5rem] rounded-b-2xl border border-warm-line bg-[#fbf8f2] p-5 sm:p-6"
    >
      <ZelligePattern className="pointer-events-none absolute -right-12 -top-12 size-44 text-forest/[0.07]" />

      <div className="relative flex items-start justify-between gap-4">
        <div>
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-forest">
            Aujourd&apos;hui
          </p>
          <h2
            id="availability-title"
            className="mt-2 font-editorial text-2xl font-semibold tracking-tight text-coal"
          >
            Disponibilités du jour
          </h2>
        </div>
        <span className="shrink-0 rounded-full border border-terracotta/30 bg-terracotta-soft px-2.5 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-coal">
          Aperçu
        </span>
      </div>

      <p className="relative mt-2 max-w-md text-xs leading-relaxed text-warm-muted">
        Quatre salles, de 8h à 18h. Sélectionnez un créneau libre pour préparer
        votre réservation.
      </p>

      <div className="relative mt-5 overflow-x-auto pb-1">
        <table className="w-full min-w-[29.5rem] border-collapse text-left">
          <caption className="sr-only">
            Disponibilités indicatives des salles, de 8h à 18h
          </caption>
          <thead>
            <tr>
              <th
                scope="col"
                className="w-[8.75rem] pb-2 pr-2 text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-warm-muted"
              >
                Salle
              </th>
              {DEMO_SLOTS.map((slot) => (
                <th
                  key={slot}
                  scope="col"
                  className="pb-2 text-center text-[0.625rem] font-medium tabular-nums text-warm-muted"
                >
                  {slot.slice(0, 2)}h
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRooms.map((room, roomIndex) => {
              const roomKey = room.id ?? `room-${roomIndex}`;

              return (
                <tr key={roomKey} className="border-t border-warm-line/70">
                  <th scope="row" className="py-2.5 pr-2 font-normal">
                    <p
                      className="line-clamp-2 max-w-[8.25rem] text-[0.8125rem] font-medium leading-snug text-coal"
                      title={room.nom}
                    >
                      {room.nom}
                    </p>
                    <p className="mt-1 text-[0.625rem] leading-snug text-warm-muted">
                      {[
                        room.ville,
                        room.capacite ? `${room.capacite} places` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </th>

                  {DEMO_SLOTS.map((slot, slotIndex) => {
                    const free = isRoomSlotFree(roomIndex, slotIndex);
                    const selected =
                      selection?.roomIndex === roomIndex &&
                      selection?.slotIndex === slotIndex;
                    const label = `${room.nom}, ${slotRange(slot)}`;

                    if (!free) {
                      return (
                        <td key={slot} className="px-0.5 py-1.5 text-center">
                          <button
                            type="button"
                            disabled
                            aria-label={`${label} — occupé`}
                            title="Occupé"
                            className="inline-flex h-8 w-full cursor-not-allowed items-center justify-center rounded-md border border-warm-line/70 bg-parchment sm:h-9"
                          >
                            <span
                              aria-hidden="true"
                              className="block h-1 w-3 rounded-full bg-warm-line"
                            />
                          </button>
                        </td>
                      );
                    }

                    return (
                      <td key={slot} className="px-0.5 py-1.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleSelect(roomIndex, slotIndex)}
                          aria-pressed={selected}
                          aria-label={`${label} — libre${
                            selected ? ", sélectionné" : ""
                          }`}
                          title={selected ? "Créneau sélectionné" : "Libre"}
                          className={`inline-flex h-8 w-full items-center justify-center rounded-md border transition duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-1 focus-visible:ring-offset-[#fbf8f2] sm:h-9 ${
                            selected
                              ? "border-forest bg-forest text-white"
                              : "border-warm-line bg-white/70 text-forest hover:border-forest/60 hover:bg-forest/5"
                          }`}
                        >
                          {selected && (
                            <Check
                              size={14}
                              strokeWidth={2.5}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="relative mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-warm-line pt-4 text-[0.6875rem] text-warm-muted">
        <span className="inline-flex items-center gap-1.5">
          <LegendSwatch variant="free" />
          Libre
        </span>
        <span className="inline-flex items-center gap-1.5">
          <LegendSwatch variant="occupied" />
          Occupé
        </span>
        <span className="inline-flex items-center gap-1.5">
          <LegendSwatch variant="selected" />
          Sélectionné
        </span>
      </div>

      <div className="relative mt-4 flex min-h-12 flex-col gap-3 border-t border-warm-line pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div aria-live="polite" className="text-sm">
          {selectedRoom ? (
            <div
              key={`${selectedRoom.id}-${selectedSlot}`}
              className="anim-home-fade-up"
            >
              <p className="font-medium text-coal">
                {selectedRoom.nom} · {slotRange(selectedSlot)}
              </p>
              <p className="mt-0.5 text-xs text-warm-muted">
                Créneau sélectionné
              </p>
            </div>
          ) : (
            <p className="text-warm-muted">
              Sélectionnez un créneau libre pour continuer.
            </p>
          )}
        </div>

        {selectedRoom && (
          <EditorialButtonLink
            key={`${selectedRoom.id}-${selectedSlot}`}
            to={reservationPath}
            size="md"
            className="anim-home-fade-up shrink-0"
          >
            Réserver
            <ArrowRight size={15} aria-hidden="true" />
          </EditorialButtonLink>
        )}
      </div>
    </section>
  );
}
