package calmaworkBE.dao;

import calmaworkBE.dto.CreneauOccupe;
import calmaworkBE.entities.Reservation;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.Collection;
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
     * US08 : créneaux réservés des salles données qui chevauchent la plage [debutMin, finMax[, en une seule requête
     * (index V7). L'appelant élargit la plage du temps de battement maximal puis filtre en mémoire par salle.
     * Même règle de chevauchement que {@link #countSallesActivesOccupees} (bornes exclues).
     */
    @Query("""
            select new calmaworkBE.dto.CreneauOccupe(r.salle.id, r.dateDebut, r.dateFin)
            from Reservation r
            where r.salle.id in :salleIds and r.dateDebut < :finMax and r.dateFin > :debutMin
            """)
    List<CreneauOccupe> findCreneauxOccupes(@Param("salleIds") Collection<Long> salleIds,
                                            @Param("debutMin") LocalDateTime debutMin,
                                            @Param("finMax") LocalDateTime finMax);
}
