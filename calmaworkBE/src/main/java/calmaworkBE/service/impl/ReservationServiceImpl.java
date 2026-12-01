package calmaworkBE.service.impl;

import calmaworkBE.dao.ReservationRepository;
import calmaworkBE.dao.SalleRepository;
import calmaworkBE.dao.UserRepository;
import calmaworkBE.dto.ApiError.FieldError;
import calmaworkBE.dto.ConformiteReservation;
import calmaworkBE.dto.CreateReservationRequest;
import calmaworkBE.dto.ReservationCreatedResponse;
import calmaworkBE.dto.ReservationResponse;
import calmaworkBE.entities.Reservation;
import calmaworkBE.entities.Salle;
import calmaworkBE.entities.User;
import calmaworkBE.entities.enums.Role;
import calmaworkBE.entities.enums.StatutPaiement;
import calmaworkBE.entities.enums.StatutReservation;
import calmaworkBE.entities.enums.TypeReservation;
import calmaworkBE.exception.BusinessValidationException;
import calmaworkBE.exception.InvalidCredentialsException;
import calmaworkBE.exception.ReservationConflictException;
import calmaworkBE.service.interfaces.RegleReservationService;
import calmaworkBE.service.interfaces.ReservationService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ReservationServiceImpl implements ReservationService {

    private static final DateTimeFormatter HH_MM = DateTimeFormatter.ofPattern("HH:mm");
    /** ISO strict : refuse 2026-02-30 au lieu de le ramener au 28. */
    private static final DateTimeFormatter ISO_DATE = DateTimeFormatter.ofPattern("uuuu-MM-dd")
            .withResolverStyle(ResolverStyle.STRICT);
    private static final DateTimeFormatter DATE_FR = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final ReservationRepository reservationRepository;
    private final SalleRepository salleRepository;
    private final UserRepository userRepository;
    private final RegleReservationService regleService;
    private final Clock clock;

    @Override
    @Transactional
    public ReservationCreatedResponse creerReservation(String emailInscrit, CreateReservationRequest request) {
        User user = userRepository.findByEmail(emailInscrit)
                .filter(User::isActif)
                .orElseThrow(() -> new InvalidCredentialsException("Authentification requise"));
        if (user.getRole() != Role.INSCRIT) { // garde-fou : déjà filtré par SecurityConfig et @PreAuthorize
            throw new AccessDeniedException("Seul un inscrit peut réserver une salle");
        }

        LocalDate date = parseDate(request.date());
        LocalTime heureDebut = LocalTime.parse(request.heureDebut(), HH_MM); // format garanti par @Pattern
        LocalTime heureFin = LocalTime.parse(request.heureFin(), HH_MM);

        // Verrou sur la salle jusqu'à la fin de la transaction : sérialise les réservations concurrentes
        Salle salle = salleRepository.findByIdForUpdate(request.salleId())
                .orElseThrow(() -> new BusinessValidationException("salleId", "Cette salle n'existe pas"));
        if (!salle.isActif()) {
            throw new BusinessValidationException("salleId", "Cette salle n'est plus proposée à la réservation");
        }

        int participants = nombreParticipants(request.typeReservation(), request.nombreParticipants(), salle);

        LocalDateTime debut = date.atTime(heureDebut);
        LocalDateTime fin = date.atTime(heureFin);
        if (!debut.isAfter(LocalDateTime.now(clock.withZone(ZoneId.systemDefault())))) {
            throw new BusinessValidationException("date", "Impossible de réserver un créneau déjà commencé ou passé");
        }

        ConformiteReservation conformite = regleService.verifierConformiteRegles(salle.getType(), heureDebut, heureFin);
        if (!conformite.conforme()) {
            throw new BusinessValidationException(conformite.violations().stream()
                    .map(v -> new FieldError("creneau", v))
                    .toList());
        }

        verifierDisponibilite(salle, debut, fin);

        Reservation reservation = reservationRepository.save(Reservation.builder()
                .user(user)
                .salle(salle)
                .dateDebut(debut)
                .dateFin(fin)
                .typeReservation(request.typeReservation())
                .nombreParticipants(participants)
                .statut(StatutReservation.CONFIRMEE)
                .statutPaiement(StatutPaiement.EN_ATTENTE)
                .build());

        return new ReservationCreatedResponse(messageConfirmation(reservation), toResponse(reservation));
    }

    /** Individuelle : toujours 1 (valeur envoyée ignorée). Groupe : obligatoire, >= 2 et <= capacité. */
    static int nombreParticipants(TypeReservation type, Integer demande, Salle salle) {
        if (type == TypeReservation.INDIVIDUELLE) {
            return 1;
        }
        if (demande == null) {
            throw new BusinessValidationException("nombreParticipants",
                    "Le nombre de participants est obligatoire pour une réservation de groupe");
        }
        if (demande < 2) {
            throw new BusinessValidationException("nombreParticipants",
                    "Une réservation de groupe compte au moins 2 participants");
        }
        if (demande > salle.getCapacite()) {
            throw new BusinessValidationException("nombreParticipants",
                    "Le nombre de participants (%d) dépasse la capacité de la salle « %s » (%d places)"
                            .formatted(demande, salle.getNom(), salle.getCapacite()));
        }
        return demande;
    }

    /**
     * Anti-chevauchement : aucune réservation non annulée de la salle ne doit couvrir
     * [debut - battement, fin + battement[. Un écart exactement égal au battement est accepté.
     */
    private void verifierDisponibilite(Salle salle, LocalDateTime debut, LocalDateTime fin) {
        int battement = regleService.getRegle(salle.getType()).tempsBattementMinutes();
        List<Reservation> conflits = reservationRepository.findChevauchements(salle.getId(),
                debut.minusMinutes(battement), fin.plusMinutes(battement), StatutReservation.ANNULEE);
        if (conflits.isEmpty()) {
            return;
        }
        Reservation existante = conflits.get(0);
        String occupee = "la salle « %s » est déjà réservée de %s à %s le %s".formatted(salle.getNom(),
                existante.getDateDebut().format(HH_MM), existante.getDateFin().format(HH_MM),
                existante.getDateDebut().format(DATE_FR));
        boolean chevauchementDirect = existante.getDateDebut().isBefore(fin) && existante.getDateFin().isAfter(debut);
        if (chevauchementDirect) {
            throw new ReservationConflictException("Ce créneau n'est pas disponible : " + occupee + ".");
        }
        throw new ReservationConflictException(("Ce créneau ne respecte pas le temps de battement de %s : %s. "
                + "Votre réservation doit commencer à %s au plus tôt ou se terminer à %s au plus tard.")
                .formatted(RegleReservationServiceImpl.formatDuree(battement), occupee,
                        existante.getDateFin().plusMinutes(battement).format(HH_MM),
                        existante.getDateDebut().minusMinutes(battement).format(HH_MM)));
    }

    private static LocalDate parseDate(String value) {
        try {
            return LocalDate.parse(value, ISO_DATE);
        } catch (DateTimeParseException e) {
            throw new BusinessValidationException("date", "La date n'est pas une date valide");
        }
    }

    private static String messageConfirmation(Reservation r) {
        String type = r.getTypeReservation() == TypeReservation.GROUPE
                ? "en groupe, %d participants".formatted(r.getNombreParticipants())
                : "individuelle";
        return "Votre réservation est confirmée : %s, le %s de %s à %s (%s).".formatted(r.getSalle().getNom(),
                r.getDateDebut().format(DATE_FR), r.getDateDebut().format(HH_MM), r.getDateFin().format(HH_MM), type);
    }

    static ReservationResponse toResponse(Reservation r) {
        Salle salle = r.getSalle();
        return new ReservationResponse(
                r.getId(),
                r.getUser() == null ? null : r.getUser().getId(),
                salle.getId(),
                salle.getNom(),
                salle.getType(),
                salle.getType().getLibelle(),
                r.getDateDebut().toLocalDate().toString(),
                r.getDateDebut().format(HH_MM),
                r.getDateFin().format(HH_MM),
                r.getTypeReservation(),
                r.getNombreParticipants(),
                r.getStatut(),
                r.getStatutPaiement(),
                r.getMontantTotal(),
                r.getDateCreation());
    }
}
