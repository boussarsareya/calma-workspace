package calmaworkBE.dao;

import calmaworkBE.entities.AutorisationParentale;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface AutorisationParentaleRepository extends JpaRepository<AutorisationParentale, Long> {

    /** Cherche par jeton UUID (JOIN FETCH pour éviter N+1 sur reservation → salle → user). */
    @Query("select a from AutorisationParentale a "
            + "join fetch a.reservation r "
            + "join fetch r.salle "
            + "join fetch r.user "
            + "where a.token = :token")
    Optional<AutorisationParentale> findByToken(@Param("token") String token);

    /** Même recherche avec verrou : deux décisions simultanées sur un même jeton sont sérialisées. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from AutorisationParentale a where a.token = :token")
    Optional<AutorisationParentale> findByTokenForUpdate(@Param("token") String token);

    /** Autorisation liée à une réservation donnée. */
    Optional<AutorisationParentale> findByReservationId(Long reservationId);

    /** Demandes encore en attente dont le délai est dépassé. */
    @Query("select a from AutorisationParentale a "
            + "join fetch a.reservation r join fetch r.salle join fetch r.user "
            + "where a.statut = calmaworkBE.entities.enums.StatutAutorisation.EN_ATTENTE "
            + "and a.tokenExpiration < :maintenant")
    List<AutorisationParentale> findEnAttenteExpirees(@Param("maintenant") LocalDateTime maintenant);

    /** Demandes en attente, non expirées, créées avant le seuil et sans rappel envoyé. */
    @Query("select a from AutorisationParentale a "
            + "join fetch a.reservation r join fetch r.salle join fetch r.user "
            + "where a.statut = calmaworkBE.entities.enums.StatutAutorisation.EN_ATTENTE "
            + "and a.dateRappel is null and a.dateCreation < :seuil and a.tokenExpiration > :maintenant")
    List<AutorisationParentale> findRappelsAEnvoyer(@Param("seuil") LocalDateTime seuil,
                                                    @Param("maintenant") LocalDateTime maintenant);

    /** Historique d'un élève, des plus récentes aux plus anciennes. */
    @Query("select a from AutorisationParentale a "
            + "join fetch a.reservation r join fetch r.salle join fetch r.user u "
            + "where u.id = :userId order by a.dateCreation desc")
    List<AutorisationParentale> findHistoriqueByUserId(@Param("userId") Long userId);

    /** Historique complet (consultation gérant). */
    @Query("select a from AutorisationParentale a "
            + "join fetch a.reservation r join fetch r.salle join fetch r.user "
            + "order by a.dateCreation desc")
    List<AutorisationParentale> findHistorique();

    /** Demandes adressées à un parent (par e-mail, casse ignorée), des plus récentes aux plus anciennes. */
    @Query("select a from AutorisationParentale a "
            + "join fetch a.reservation r join fetch r.salle join fetch r.user "
            + "where lower(a.emailParent) = lower(:email) order by r.dateDebut desc")
    List<AutorisationParentale> findByEmailParent(@Param("email") String email);
}
