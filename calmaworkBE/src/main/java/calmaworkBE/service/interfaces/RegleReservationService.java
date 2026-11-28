package calmaworkBE.service.interfaces;

import calmaworkBE.dto.ConformiteReservation;
import calmaworkBE.dto.RegleReservationRequest;
import calmaworkBE.dto.RegleReservationResponse;
import calmaworkBE.entities.enums.TypeSalle;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

/**
 * Règles de réservation par type de salle (US06) : horaires d'ouverture, durée maximale, temps de battement.
 * Les méthodes de vérification sont destinées à la recherche de disponibilités (US08) et à la validation des
 * créneaux (US13).
 */
public interface RegleReservationService {

    /** Règles de tous les types de salle, dans l'ordre de l'enum ; valeurs par défaut pour un type non paramétré. */
    List<RegleReservationResponse> listRegles();

    /** Règles d'un type (valeurs par défaut s'il n'est pas paramétré). */
    RegleReservationResponse getRegle(TypeSalle typeSalle);

    /**
     * Crée ou met à jour (upsert) les règles d'un type de salle.
     *
     * @throws calmaworkBE.exception.BusinessValidationException si ouverture >= fermeture
     *                                                           ou si la durée max dépasse l'amplitude horaire
     */
    RegleReservationResponse upsertRegle(TypeSalle typeSalle, RegleReservationRequest request);

    /**
     * Vérifie qu'un créneau d'une même journée respecte les horaires d'ouverture et la durée maximale du type.
     * Ne vérifie pas le temps de battement, qui dépend des réservations voisines : voir {@link #respecteTempsBattement}.
     */
    ConformiteReservation verifierConformiteRegles(TypeSalle typeSalle, LocalTime heureDebut, LocalTime heureFin);

    /** Variante datée : vérifie en plus que le créneau commence et se termine le même jour. */
    ConformiteReservation verifierConformiteRegles(TypeSalle typeSalle, LocalDateTime debut, LocalDateTime fin);

    /**
     * Vrai si l'écart entre la fin d'une réservation et le début de la suivante (même salle) est au moins égal
     * au temps de battement du type. L'ordre des deux réservations est indifférent.
     */
    boolean respecteTempsBattement(TypeSalle typeSalle, LocalDateTime finPrecedente, LocalDateTime debutSuivante);
}
