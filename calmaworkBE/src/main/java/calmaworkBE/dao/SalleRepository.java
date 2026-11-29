package calmaworkBE.dao;

import calmaworkBE.entities.Salle;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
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

    /** US07 / US08 : salles proposées aux utilisateurs (actives uniquement), avec leurs équipements, en une requête. */
    @EntityGraph(attributePaths = "equipements")
    List<Salle> findAllByActifTrue(Sort sort);

    /** US07 : détail d'une salle, vide si elle n'existe pas ou est désactivée. */
    @EntityGraph(attributePaths = "equipements")
    Optional<Salle> findWithEquipementsByIdAndActifTrue(Long id);

    boolean existsByNomIgnoreCase(String nom);

    boolean existsByNomIgnoreCaseAndIdNot(String nom, Long id);

    long countByActifTrue();

    List<Salle> findAllByOrderByDateCreationDesc(Pageable pageable);
}
