package calmaworkBE.dao;

import calmaworkBE.entities.UserSubscription;
import calmaworkBE.entities.enums.StatutAbonnement;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface UserSubscriptionRepository extends JpaRepository<UserSubscription, Long> {
    List<UserSubscription> findByUserIdOrderByCreatedAtDesc(Long userId);

    Optional<UserSubscription> findTopByUserIdAndStatusInOrderByCreatedAtDesc(Long userId, Collection<StatutAbonnement> statuses);

    boolean existsByUserIdAndStatusIn(Long userId, Collection<StatutAbonnement> statuses);

    boolean existsByPlanIdAndStatusIn(Long planId, Collection<StatutAbonnement> statuses);

    long countByStatus(StatutAbonnement status);

    long countByPlanId(Long planId);
    long countByPlanIdAndStatusIn(Long planId, Collection<StatutAbonnement> statuses);

    List<UserSubscription> findByStatusAndCurrentPeriodEndLessThanEqual(
            StatutAbonnement status, LocalDateTime end);

    List<UserSubscription> findByStatusInAndCurrentPeriodEndLessThanEqual(
            Collection<StatutAbonnement> statuses, LocalDateTime end);

    List<UserSubscription> findByStatusAndCurrentPeriodEndBetweenAndLastReminderSentAtIsNull(
            StatutAbonnement status, LocalDateTime start, LocalDateTime end);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from UserSubscription s join fetch s.plan where s.id = :id")
    Optional<UserSubscription> findByIdForUpdate(@Param("id") Long id);

    @Query("select s from UserSubscription s join fetch s.user join fetch s.plan order by s.createdAt desc")
    List<UserSubscription> findAllForManager();

    @Query("select coalesce(sum(function('timestampdiff', minute, r.dateDebut, r.dateFin)), 0) "
            + "from Reservation r where r.subscription.id = :subscriptionId "
            + "and r.statut <> calmaworkBE.entities.enums.StatutReservation.ANNULEE "
            + "and r.dateDebut >= :periodStart and r.dateDebut < :periodEnd "
            + "and (:excludeId is null or r.id <> :excludeId)")
    Long sumUsedMinutes(@Param("subscriptionId") Long subscriptionId,
                        @Param("periodStart") LocalDateTime periodStart,
                        @Param("periodEnd") LocalDateTime periodEnd,
                        @Param("excludeId") Long excludeId);

    @Query("select count(r) from Reservation r where r.subscription.id = :subscriptionId "
            + "and r.statut <> calmaworkBE.entities.enums.StatutReservation.ANNULEE "
            + "and r.dateDebut >= :periodStart and r.dateDebut < :periodEnd "
            + "and (:excludeId is null or r.id <> :excludeId)")
    long countReservations(@Param("subscriptionId") Long subscriptionId,
                           @Param("periodStart") LocalDateTime periodStart,
                           @Param("periodEnd") LocalDateTime periodEnd,
                           @Param("excludeId") Long excludeId);
}
