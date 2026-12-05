package calmaworkBE.dao;

import calmaworkBE.entities.RegleReservation;
import calmaworkBE.entities.enums.TypeSalle;
import org.springframework.data.domain.Pageable;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface RegleReservationRepository extends JpaRepository<RegleReservation, Long> {

    Optional<RegleReservation> findByTypeSalle(TypeSalle typeSalle);

    List<RegleReservation> findAllByOrderByUpdatedAtDesc(Pageable pageable);
}
