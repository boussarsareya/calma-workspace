package calmaworkBE.dao;

import calmaworkBE.entities.User;
import calmaworkBE.entities.enums.Role;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    boolean existsByEmail(String email);

    Optional<User> findByEmail(String email);

    boolean existsByRole(Role role);

    List<User> findByRoleIn(Collection<Role> roles, Sort sort);
}
