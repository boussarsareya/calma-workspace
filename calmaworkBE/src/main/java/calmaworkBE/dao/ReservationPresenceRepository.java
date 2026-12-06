package calmaworkBE.dao;

import calmaworkBE.entities.ReservationPresence;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ReservationPresenceRepository extends JpaRepository<ReservationPresence, Long> {

    boolean existsByReservationId(Long reservationId);

    @EntityGraph(attributePaths = "checkedBy")
    Optional<ReservationPresence> findByReservationId(Long reservationId);

    @EntityGraph(attributePaths = "checkedBy")
    List<ReservationPresence> findByReservationIdIn(Collection<Long> reservationIds);
}
