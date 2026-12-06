package calmaworkBE.service.impl;

import calmaworkBE.dao.ReservationPresenceRepository;
import calmaworkBE.dao.ReservationRepository;
import calmaworkBE.dao.UserRepository;
import calmaworkBE.dto.CheckInDashboardResponse;
import calmaworkBE.dto.CheckInReservationResponse;
import calmaworkBE.dto.CheckInScanResponse;
import calmaworkBE.entities.Reservation;
import calmaworkBE.entities.ReservationPresence;
import calmaworkBE.entities.User;
import calmaworkBE.entities.enums.Role;
import calmaworkBE.entities.enums.StatutReservation;
import calmaworkBE.exception.BusinessValidationException;
import calmaworkBE.exception.InvalidCredentialsException;
import calmaworkBE.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CheckInService {

    private static final DateTimeFormatter HH_MM = DateTimeFormatter.ofPattern("HH:mm");

    private final ReservationRepository reservationRepository;
    private final ReservationPresenceRepository presenceRepository;
    private final UserRepository userRepository;
    private final CheckInQrTokenService qrTokenService;
    private final Clock clock;

    @Value("${calma.checkin.before-start-minutes:30}")
    private int beforeStartMinutes;

    @Value("${calma.checkin.after-end-minutes:15}")
    private int afterEndMinutes;

    @Transactional(readOnly = true)
    public CheckInScanResponse verifierQr(String token) {
        Reservation reservation = chargerReservation(token);
        ReservationPresence presence = presenceRepository.findByReservationId(reservation.getId()).orElse(null);
        String message = messageValidation(reservation, presence);
        return toScanResponse(reservation, presence, message);
    }

    @Transactional
    public CheckInScanResponse confirmerArrivee(String emailAgent, String token) {
        long reservationId = qrTokenService.reservationIdFrom(token);
        Reservation reservation = reservationRepository.findByIdForCheckIn(reservationId)
                .orElseThrow(() -> new ResourceNotFoundException("Réservation introuvable."));
        verifierJetonPourReservation(token, reservation);

        ReservationPresence existante = presenceRepository.findByReservationId(reservationId).orElse(null);
        String message = messageValidation(reservation, existante);
        if (existante != null) {
            throw new BusinessValidationException("presence", message);
        }
        if (!message.equals("Arrivée confirmable.")) {
            throw new BusinessValidationException("reservation", message);
        }

        User agent = userRepository.findByEmail(emailAgent)
                .filter(User::isActif)
                .filter(user -> user.getRole() == Role.AGENT_SUIVI)
                .orElseThrow(() -> new InvalidCredentialsException("Accès réservé à un agent de suivi actif."));
        ReservationPresence presence = new ReservationPresence();
        presence.setReservation(reservation);
        presence.setUser(reservation.getUser());
        presence.setCheckedBy(agent);
        presence.setStatus("PRESENT");
        presence.setCheckInTime(maintenant());
        presence = presenceRepository.saveAndFlush(presence);
        return toScanResponse(reservation, presence, "Arrivée enregistrée avec succès.");
    }

    @Transactional(readOnly = true)
    public CheckInDashboardResponse tableauDeBord(LocalDate date, Long salleId, String recherche) {
        LocalDate selectedDate = date == null ? maintenant().toLocalDate() : date;
        LocalDateTime debut = selectedDate.atStartOfDay();
        List<Reservation> reservations = reservationRepository.findPourCheckIn(
                debut, selectedDate.plusDays(1).atStartOfDay(), salleId,
                recherche == null || recherche.isBlank() ? null : recherche.trim());
        List<Long> ids = reservations.stream().map(Reservation::getId).toList();
        Map<Long, ReservationPresence> presences = ids.isEmpty() ? Map.of()
                : presenceRepository.findByReservationIdIn(ids).stream()
                .collect(Collectors.toMap(p -> p.getReservation().getId(), p -> p));
        LocalDateTime maintenant = maintenant();
        List<CheckInReservationResponse> rows = reservations.stream()
                .map(reservation -> toReservationResponse(reservation, presences.get(reservation.getId()), maintenant))
                .toList();

        long prevues = reservations.stream().filter(r -> r.getStatut() == StatutReservation.CONFIRMEE).count();
        long arrivees = reservations.stream()
                .filter(r -> r.getStatut() == StatutReservation.CONFIRMEE && presences.containsKey(r.getId()))
                .count();
        long absents = reservations.stream()
                .filter(r -> r.getStatut() == StatutReservation.CONFIRMEE && !presences.containsKey(r.getId()))
                .filter(r -> maintenant.isAfter(r.getDateFin().plusMinutes(afterEndMinutes)))
                .count();
        return new CheckInDashboardResponse(
                selectedDate.toString(), prevues, arrivees, Math.max(0, prevues - arrivees - absents), absents, rows);
    }

    private Reservation chargerReservation(String token) {
        long reservationId = qrTokenService.reservationIdFrom(token);
        Reservation reservation = reservationRepository.findByIdWithCheckInDetails(reservationId)
                .orElseThrow(() -> new ResourceNotFoundException("Réservation introuvable."));
        verifierJetonPourReservation(token, reservation);
        if (reservation.getUser() == null) {
            throw new ResourceNotFoundException("Réservation introuvable.");
        }
        return reservation;
    }

    private void verifierJetonPourReservation(String token, Reservation reservation) {
        if (qrTokenService.reservationIdFrom(token) != reservation.getId()) {
            throw new BusinessValidationException("qrCode", "QR Code invalide ou expiré.");
        }
    }

    private String messageValidation(Reservation reservation, ReservationPresence presence) {
        if (reservation.getUser() == null) {
            return "Réservation introuvable.";
        }
        if (presence != null) {
            return "Présence déjà enregistrée.";
        }
        if (reservation.getStatut() == StatutReservation.ANNULEE) {
            return "Réservation annulée.";
        }
        if (reservation.getStatut() != StatutReservation.CONFIRMEE) {
            return "Réservation non confirmée.";
        }
        LocalDateTime maintenant = maintenant();
        if (!reservation.getDateDebut().toLocalDate().equals(maintenant.toLocalDate())) {
            return "La réservation ne correspond pas à la date du jour.";
        }
        if (maintenant.isBefore(reservation.getDateDebut().minusMinutes(beforeStartMinutes))) {
            return "Arrivée trop anticipée.";
        }
        if (maintenant.isAfter(reservation.getDateFin().plusMinutes(afterEndMinutes))) {
            return "Créneau expiré.";
        }
        return "Arrivée confirmable.";
    }

    private CheckInScanResponse toScanResponse(Reservation reservation, ReservationPresence presence, String message) {
        return new CheckInScanResponse(
                "Arrivée confirmable.".equals(message),
                message,
                reservation.getId(),
                reservation.getUser() == null ? "—" : reservation.getUser().getPrenom() + " " + reservation.getUser().getNom(),
                reservation.getSalle().getId(),
                reservation.getSalle().getNom(),
                reservation.getDateDebut().toLocalDate().toString(),
                reservation.getDateDebut().format(HH_MM),
                reservation.getDateFin().format(HH_MM),
                reservation.getTypeReservation(),
                reservation.getNombreParticipants(),
                reservation.getStatut(),
                presence == null ? (reservation.getStatut() == StatutReservation.CONFIRMEE ? "EN_ATTENTE" : "REFUSEE") : presence.getStatus(),
                presence == null ? null : presence.getCheckInTime(),
                presence == null ? null : presence.getCheckedBy().getPrenom() + " " + presence.getCheckedBy().getNom());
    }

    private CheckInReservationResponse toReservationResponse(
            Reservation reservation, ReservationPresence presence, LocalDateTime maintenant) {
        String presenceStatus;
        if (presence != null) {
            presenceStatus = "PRESENT";
        } else if (reservation.getStatut() != StatutReservation.CONFIRMEE) {
            presenceStatus = "NON_CONFIRMEE";
        } else if (maintenant.isAfter(reservation.getDateFin().plusMinutes(afterEndMinutes))) {
            presenceStatus = "ABSENT";
        } else {
            presenceStatus = "EN_ATTENTE";
        }
        return new CheckInReservationResponse(
                reservation.getId(),
                reservation.getUser() == null ? "—" : reservation.getUser().getPrenom() + " " + reservation.getUser().getNom(),
                reservation.getSalle().getId(),
                reservation.getSalle().getNom(),
                reservation.getDateDebut().toLocalDate().toString(),
                reservation.getDateDebut().format(HH_MM),
                reservation.getDateFin().format(HH_MM),
                reservation.getTypeReservation(),
                reservation.getNombreParticipants(),
                reservation.getStatut(),
                presenceStatus,
                presence == null ? null : presence.getCheckInTime(),
                presence == null ? null : presence.getCheckedBy().getPrenom() + " " + presence.getCheckedBy().getNom());
    }

    private LocalDateTime maintenant() {
        return LocalDateTime.now(clock.withZone(ZoneId.systemDefault()));
    }
}
