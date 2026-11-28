package calmaworkBE.dao;

import calmaworkBE.entities.Reservation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    /** Nombre de réservations (passées ou à venir) liées à une salle : bloque sa suppression (US05). */
    long countBySalleId(Long salleId);
}
