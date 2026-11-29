package calmaworkBE.dao;

import calmaworkBE.entities.Reservation;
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
}
