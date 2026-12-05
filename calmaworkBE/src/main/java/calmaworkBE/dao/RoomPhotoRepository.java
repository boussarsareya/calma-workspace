package calmaworkBE.dao;

import calmaworkBE.entities.SallePhoto;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RoomPhotoRepository extends JpaRepository<SallePhoto, Long> {

    List<SallePhoto> findBySalleIdOrderByOrdreAffichageAscIdAsc(Long salleId);

    Optional<SallePhoto> findBySalleIdAndId(Long salleId, Long photoId);
}
