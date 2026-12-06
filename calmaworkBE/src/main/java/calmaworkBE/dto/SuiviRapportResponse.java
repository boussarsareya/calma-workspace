package calmaworkBE.dto;

import java.util.List;

/** Rapport d'activité de l'agent de suivi sur une période (réservations, présences, occupation par salle). */
public record SuiviRapportResponse(
        String debut,
        String fin,
        long reservations,
        long confirmees,
        long terminees,
        long annulees,
        long enAttenteAutorisation,
        long arrivees,
        long absents,
        /** Arrivées / (arrivées + absents), en pourcentage ; null tant qu'aucun créneau n'est échu. */
        Integer tauxPresence,
        double heuresReservees,
        List<SalleLigne> parSalle,
        List<JourLigne> parJour
) {
    public record SalleLigne(Long salleId, String salleNom, long reservations, double heuresReservees,
                             long arrivees, long absents) {
    }

    public record JourLigne(String date, long reservations, long arrivees, long absents) {
    }
}
