package calmaworkBE.dao;

import calmaworkBE.entities.Salle;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.domain.Pageable;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SalleRepository extends JpaRepository<Salle, Long> {

    /** Toutes les salles avec leurs équipements, en une requête (pas de N+1). */
    @EntityGraph(attributePaths = "equipements")
    List<Salle> findAllBy(Sort sort);

    @EntityGraph(attributePaths = "equipements")
    Optional<Salle> findWithEquipementsById(Long id);

    boolean existsByNomIgnoreCase(String nom);

    boolean existsByNomIgnoreCaseAndIdNot(String nom, Long id);

    long countByActifTrue();

    List<Salle> findAllByOrderByDateCreationDesc(Pageable pageable);

    /** Salles proposées à la réservation (actives), avec leurs équipements. */
    @EntityGraph(attributePaths = "equipements")
    List<Salle> findAllByActifTrue(Sort sort);

    /**
     * US09 : verrou exclusif sur la salle pendant la création d'une réservation. Deux réservations simultanées
     * de la même salle sont ainsi sérialisées : la seconde voit la première lors du contrôle de chevauchement.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from Salle s where s.id = :id")
    Optional<Salle> findByIdForUpdate(@Param("id") Long id);
}
