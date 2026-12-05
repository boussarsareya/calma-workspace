package calmaworkBE.dao;

import calmaworkBE.entities.Paiement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PaiementRepository extends JpaRepository<Paiement, Long> {

    boolean existsByReservationId(Long reservationId);

    Optional<Paiement> findByReservationId(Long reservationId);

    /** US17 : charge un paiement avec toutes ses associations (évite N+1). */
    @Query("select p from Paiement p "
         + "join fetch p.reservation r "
         + "join fetch r.salle "
         + "left join fetch r.user "
         + "join fetch p.agent "
         + "where p.id = :id")
    Optional<Paiement> findByIdWithDetails(@Param("id") Long id);

    /** US17 : tous les paiements triés du plus récent au plus ancien. */
    @Query("select p from Paiement p "
         + "join fetch p.reservation r "
         + "join fetch r.salle "
         + "left join fetch r.user "
         + "join fetch p.agent "
         + "order by p.datePaiement desc")
    List<Paiement> findAllWithDetails();
}
