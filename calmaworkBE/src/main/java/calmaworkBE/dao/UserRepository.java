package calmaworkBE.dao;

import calmaworkBE.entities.User;
import calmaworkBE.entities.enums.Role;
import org.springframework.data.domain.Sort;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import jakarta.persistence.LockModeType;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    boolean existsByEmail(String email);

    boolean existsByEmailAndIdNot(String email, Long id);

    Optional<User> findByEmail(String email);

    boolean existsByRole(Role role);

    List<User> findByRoleIn(Collection<Role> roles, Sort sort);

    long countByRoleIn(Collection<Role> roles);

    long countByRoleInAndActifTrue(Collection<Role> roles);

    List<User> findByRoleInOrderByDateCreationDesc(Collection<Role> roles, Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from User u where u.id = :id")
    Optional<User> findByIdForUpdate(@Param("id") Long id);
}
