package calmaworkBE.dto;

import java.util.List;

/**
 * Réponse de GET /api/salles/{id}/creneaux-valides (US13) : uniquement des créneaux réservables, avec les règles
 * appliquées. Heures au format « HH:mm ».
 *
 * @param plagesLibres périodes entièrement libres (temps de battement déjà retiré)
 * @param creneaux     débuts possibles, chacun avec ses heures de fin autorisées (durée max et disponibilité incluses)
 */
public record CreneauxValidesResponse(
        Long salleId,
        String salleNom,
        String salleTypeLibelle,
        int capacite,
        String date,
        int participants,
        Regles regles,
        List<Plage> plagesLibres,
        List<Creneau> creneaux
) {

    public record Regles(String heureOuverture, String heureFermeture, int dureeMaxMinutes,
                         int tempsBattementMinutes, int pasMinutes) {
    }

    public record Plage(String heureDebut, String heureFin) {
    }

    public record Creneau(String heureDebut, List<String> heuresFin) {
    }
}
