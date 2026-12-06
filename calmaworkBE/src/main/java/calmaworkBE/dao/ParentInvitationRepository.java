package calmaworkBE.dao;

import calmaworkBE.entities.ParentInvitation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ParentInvitationRepository extends JpaRepository<ParentInvitation, Long> {
    Optional<ParentInvitation> findByToken(String token);
}
