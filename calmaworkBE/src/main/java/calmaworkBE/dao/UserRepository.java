package calmaworkBE.dao;

import calmaworkBE.entities.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    boolean existsByEmail(String email);

    /** Utile à US02 (authentification). */
    Optional<User> findByEmail(String email);
}
