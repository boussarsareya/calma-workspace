package calmaworkBE.dto;

import calmaworkBE.entities.enums.TypeReservation;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

/**
 * Corps de POST /api/reservations (US09). Date au format « YYYY-MM-DD », heures au format « HH:mm ».
 * {@code nombreParticipants} est ignoré (forcé à 1) pour une réservation individuelle et obligatoire pour un groupe :
 * ces règles croisées, la capacité et les règles du type de salle sont vérifiées par le service.
 */
public record CreateReservationRequest(
        @NotNull(message = "La salle est obligatoire")
        Long salleId,

        @NotBlank(message = "La date est obligatoire")
        @Pattern(regexp = "^\\d{4}-\\d{2}-\\d{2}$", message = "La date doit être au format AAAA-MM-JJ")
        String date,

        @NotBlank(message = "L'heure de début est obligatoire")
        @Pattern(regexp = RegleReservationRequest.HEURE_REGEX, message = "L'heure de début doit être au format HH:mm")
        String heureDebut,

        @NotBlank(message = "L'heure de fin est obligatoire")
        @Pattern(regexp = RegleReservationRequest.HEURE_REGEX, message = "L'heure de fin doit être au format HH:mm")
        String heureFin,

        @NotNull(message = "Le type de réservation est obligatoire")
        TypeReservation typeReservation,

        Integer nombreParticipants,

        /** Obligatoire pour un élève du secondaire (Profil.ELEVE_SECONDAIRE) ; ignoré sinon. */
        String emailParent
) {
}
