package calmaworkBE.dao;

import calmaworkBE.entities.Notification;
import calmaworkBE.entities.enums.NotificationStatus;
import calmaworkBE.entities.enums.NotificationType;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findTop50ByUserIdAndChannelAndStatusOrderByCreatedAtDesc(
            Long userId, calmaworkBE.entities.enums.NotificationChannel channel, NotificationStatus status);

    long countByUserIdAndChannelAndStatusAndReadFalse(
            Long userId, calmaworkBE.entities.enums.NotificationChannel channel, NotificationStatus status);

    Optional<Notification> findByIdAndUserId(Long id, Long userId);

    Optional<Notification> findByDeliveryKey(String deliveryKey);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select n from Notification n where n.status = calmaworkBE.entities.enums.NotificationStatus.PENDING "
            + "and n.scheduledAt <= :now order by n.scheduledAt, n.id")
    List<Notification> findDueForDelivery(@Param("now") LocalDateTime now, Pageable pageable);

    @Query("select n from Notification n where n.status = :status order by n.createdAt desc")
    List<Notification> findRecentByStatus(@Param("status") NotificationStatus status, Pageable pageable);

    long countByNotificationTypeInAndStatus(
            List<NotificationType> types, NotificationStatus status);

    long countByStatus(NotificationStatus status);

    long countByStatusAndNotificationTypeIn(NotificationStatus status, List<NotificationType> types);

    @Query("select n from Notification n where n.reservation.id = :reservationId "
            + "and n.notificationType in :types and n.status in :statuses")
    List<Notification> findByReservationAndTypesAndStatuses(@Param("reservationId") Long reservationId,
                                                             @Param("types") List<NotificationType> types,
                                                             @Param("statuses") List<NotificationStatus> statuses);
}
