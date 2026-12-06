package calmaworkBE.dao;

import calmaworkBE.entities.Reservation;
import calmaworkBE.entities.enums.StatutPaiement;
import calmaworkBE.entities.enums.StatutReservation;
import org.springframework.data.domain.Pageable;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Lock;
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

    /** US16 : réservations CONFIRMEE en attente de paiement, triées par date croissante. */
    @Query("select r from Reservation r join fetch r.salle join fetch r.user "
            + "where r.statut = calmaworkBE.entities.enums.StatutReservation.CONFIRMEE "
            + "and r.statutPaiement = calmaworkBE.entities.enums.StatutPaiement.EN_ATTENTE "
            + "order by r.dateDebut asc")
    List<Reservation> findAEncaisser();

    /** US20 : réservations CONFIRMEE en attente de paiement (alias sémantique de findAEncaisser). */
    @Query("select r from Reservation r join fetch r.salle join fetch r.user "
            + "where r.statut = calmaworkBE.entities.enums.StatutReservation.CONFIRMEE "
            + "and r.statutPaiement = calmaworkBE.entities.enums.StatutPaiement.EN_ATTENTE "
            + "order by r.dateDebut asc")
    List<Reservation> findImpayees();

    /**
     * Chevauchements en excluant une réservation spécifique (pour la modification US1 et l'approbation US2).
     * Même logique que findChevauchements mais ignore l'ID fourni.
     */
    @Query("select r from Reservation r where r.salle.id = :salleId and r.id <> :excludeId "
            + "and r.statut <> :exclu "
            + "and r.dateDebut < :fin and r.dateFin > :debut order by r.dateDebut")
    List<Reservation> findChevauchementsSansReservation(@Param("salleId") Long salleId,
                                                         @Param("debut") java.time.LocalDateTime debut,
                                                         @Param("fin") java.time.LocalDateTime fin,
                                                         @Param("exclu") StatutReservation exclu,
                                                         @Param("excludeId") Long excludeId);

    /** Gérant : toutes les réservations avec salle et inscrit, triées par date décroissante (les plus récentes d'abord). */
    @Query("select r from Reservation r join fetch r.salle left join fetch r.user order by r.dateDebut desc")
    List<Reservation> findAllForGerant();

    /** US08 : réservations non annulées, toutes salles, qui chevauchent [debut, fin[ (une requête pour la frise du jour). */
    @Query("select r from Reservation r join fetch r.salle where r.statut <> :exclu "
            + "and r.dateDebut < :fin and r.dateFin > :debut")
    List<Reservation> findActivesEntre(@Param("debut") LocalDateTime debut, @Param("fin") LocalDateTime fin,
                                       @Param("exclu") StatutReservation exclu);

    /** US18 : planning du jour — réservations CONFIRMEE de salles actives pour la journée demandée. */
    @Query("select r from Reservation r "
         + "join fetch r.salle s "
         + "left join fetch r.user "
         + "where s.actif = true "
         + "and r.statut = calmaworkBE.entities.enums.StatutReservation.CONFIRMEE "
         + "and r.dateDebut >= :debut and r.dateDebut < :fin "
         + "order by s.nom asc, r.dateDebut asc")
    List<Reservation> findConfirmeesDuJour(@Param("debut") LocalDateTime debut,
                                           @Param("fin") LocalDateTime fin);

    @Query("select r from Reservation r join fetch r.salle join fetch r.user "
            + "where r.statut = calmaworkBE.entities.enums.StatutReservation.CONFIRMEE "
            + "and r.statutPaiement = calmaworkBE.entities.enums.StatutPaiement.PAYE "
            + "and r.dateFin > :now order by r.dateDebut")
    List<Reservation> findConfirmeesPayeesFutures(@Param("now") LocalDateTime now);

    @Query("select r from Reservation r join fetch r.salle left join fetch r.user "
            + "where r.id = :id")
    java.util.Optional<Reservation> findByIdWithCheckInDetails(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from Reservation r join fetch r.salle left join fetch r.user where r.id = :id")
    java.util.Optional<Reservation> findByIdForCheckIn(@Param("id") Long id);

    @Query("select r from Reservation r join fetch r.salle s left join fetch r.user u "
            + "where r.dateDebut >= :debut and r.dateDebut < :fin "
            + "and (:salleId is null or s.id = :salleId) "
            + "and (:recherche is null or lower(concat(coalesce(u.prenom, ''), ' ', coalesce(u.nom, ''))) "
            + "like lower(concat('%', :recherche, '%')) or lower(s.nom) like lower(concat('%', :recherche, '%'))) "
            + "order by r.dateDebut asc")
    List<Reservation> findPourCheckIn(@Param("debut") LocalDateTime debut,
                                      @Param("fin") LocalDateTime fin,
                                      @Param("salleId") Long salleId,
                                      @Param("recherche") String recherche);
}
