package calmaworkBE.dao;

import calmaworkBE.entities.Reservation;
import calmaworkBE.entities.enums.StatutReservation;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    /** Nombre de réservations (passées ou à venir) liées à une salle : bloque sa suppression (US05). */
    long countBySalleId(Long salleId);

    /** Réservations commençant dans [debut, fin[ (tableau de bord). */
    @Query("select count(r) from Reservation r where r.dateDebut >= :debut and r.dateDebut < :fin")
    long countByDateDebutBetween(@Param("debut") LocalDateTime debut, @Param("fin") LocalDateTime fin);

    @Query("select r.dateDebut from Reservation r where r.dateDebut >= :debut and r.dateDebut < :fin")
    List<LocalDateTime> findDatesDebutBetween(@Param("debut") LocalDateTime debut, @Param("fin") LocalDateTime fin);

    /** Salles actives ayant au moins une réservation qui chevauche [debut, fin[. */
    @Query("select count(distinct r.salle.id) from Reservation r "
            + "where r.salle.actif = true and r.dateDebut < :fin and r.dateFin > :debut")
    long countSallesActivesOccupees(@Param("debut") LocalDateTime debut, @Param("fin") LocalDateTime fin);

    @Query("select r from Reservation r join fetch r.salle order by r.dateCreation desc")
    List<calmaworkBE.entities.Reservation> findRecentes(Pageable pageable);

    /**
     * US09 : réservations non annulées de la salle qui chevauchent [debut, fin[ (bornes déjà élargies du temps de
     * battement par l'appelant). Deux créneaux qui se touchent exactement ne se chevauchent pas.
     */
    @Query("select r from Reservation r where r.salle.id = :salleId and r.statut <> :exclu "
            + "and r.dateDebut < :fin and r.dateFin > :debut order by r.dateDebut")
    List<Reservation> findChevauchements(@Param("salleId") Long salleId,
                                         @Param("debut") LocalDateTime debut,
                                         @Param("fin") LocalDateTime fin,
                                         @Param("exclu") StatutReservation exclu);

    /** US12 : réservations d'un utilisateur avec leur salle (une seule requête), de la plus ancienne à la plus récente. */
    @Query("select r from Reservation r join fetch r.salle where r.user.id = :userId order by r.dateDebut asc, r.id asc")
    List<Reservation> findByUserIdWithSalle(@Param("userId") Long userId);

    /** US08 : réservations non annulées, toutes salles, qui chevauchent [debut, fin[ (une requête pour la frise du jour). */
    @Query("select r from Reservation r join fetch r.salle where r.statut <> :exclu "
            + "and r.dateDebut < :fin and r.dateFin > :debut")
    List<Reservation> findActivesEntre(@Param("debut") LocalDateTime debut, @Param("fin") LocalDateTime fin,
                                       @Param("exclu") StatutReservation exclu);
}
