package calmaworkBE.dao;

import calmaworkBE.entities.Tarif;
import calmaworkBE.entities.enums.TypeSalle;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TarifRepository extends JpaRepository<Tarif, Long> {

    Optional<Tarif> findByTypeSalle(TypeSalle typeSalle);
}
