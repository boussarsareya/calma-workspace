package calmaworkBE.service.impl;

import calmaworkBE.dao.AutorisationParentaleRepository;
import calmaworkBE.dao.ReservationRepository;
import calmaworkBE.dao.SalleRepository;
import calmaworkBE.dao.UserRepository;
import calmaworkBE.dto.AutorisationHistoriqueResponse;
import calmaworkBE.dto.AutorisationParentaleResponse;
import calmaworkBE.dto.DecisionAutorisationRequest;
import calmaworkBE.dto.ParentDemandeResponse;
import calmaworkBE.entities.AutorisationParentale;
import calmaworkBE.entities.Reservation;
import calmaworkBE.entities.User;
import calmaworkBE.entities.enums.StatutAutorisation;
import calmaworkBE.entities.enums.StatutReservation;
import calmaworkBE.exception.DejaTraiteeException;
import calmaworkBE.exception.ResourceNotFoundException;
import calmaworkBE.exception.TokenExpireException;
import calmaworkBE.service.interfaces.AutorisationParentaleService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class AutorisationParentaleServiceImpl implements AutorisationParentaleService {

    private static final DateTimeFormatter HH_MM = DateTimeFormatter.ofPattern("HH:mm");
    private static final DateTimeFormatter ISO_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss");
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("yyyy-MM-dd");

    @Value("${calma.autorisation.expiration-heures:24}")
    private int expirationHeures;

    @Value("${calma.autorisation.rappel-heures:12}")
    private int rappelHeures;

    private final AutorisationParentaleRepository autorisationRepository;
    private final ReservationRepository reservationRepository;
    private final SalleRepository salleRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;
    private final ReservationNotificationService reservationNotificationService;
    private final Clock clock;

    @Override
    @Transactional
    public AutorisationParentaleResponse getParToken(String token) {
        AutorisationParentale a = autorisationRepository.findByToken(token)
                .orElseThrow(() -> new ResourceNotFoundException("Lien d'autorisation introuvable ou invalide"));
        if (estEchue(a)) {
            expirer(a);
        }
        return toResponse(a);
    }

    @Override
    @Transactional
    public AutorisationParentaleResponse prendreDecision(String token, DecisionAutorisationRequest request) {
        // Verrou sur la demande : une seule décision possible, même en cas de double clic ou d'onglets multiples
        autorisationRepository.findByTokenForUpdate(token)
                .orElseThrow(() -> new ResourceNotFoundException("Lien d'autorisation introuvable ou invalide"));
        AutorisationParentale a = autorisationRepository.findByToken(token).orElseThrow();

        if (estEchue(a)) {
            expirer(a);
            throw new TokenExpireException("Ce lien d'autorisation a expiré. Le créneau a été libéré.");
        }
        if (a.getStatut() != StatutAutorisation.EN_ATTENTE) {
            throw new DejaTraiteeException("Cette demande d'autorisation a déjà été traitée.");
        }

        Reservation reservation = a.getReservation();
        if (StatutAutorisation.valueOf(request.decision()) == StatutAutorisation.APPROUVEE) {
            // Verrou sur la salle (comme à la création) : un créneau ne peut être attribué qu'à une réservation
            salleRepository.findByIdForUpdate(reservation.getSalle().getId());
            boolean creneauLibre = reservation.getDateFin().isAfter(maintenant())
                    && reservationRepository.findChevauchementsSansReservation(
                            reservation.getSalle().getId(),
                            reservation.getDateDebut(),
                            reservation.getDateFin(),
                            StatutReservation.ANNULEE,
                            reservation.getId()).isEmpty();
            if (creneauLibre) {
                reservation.setStatut(StatutReservation.CONFIRMEE);
                a.setStatut(StatutAutorisation.APPROUVEE);
            } else {
                reservation.setStatut(StatutReservation.ANNULEE);
                a.setStatut(StatutAutorisation.CRENEAU_INDISPONIBLE);
            }
        } else {
            reservation.setStatut(StatutReservation.ANNULEE);
            a.setStatut(StatutAutorisation.REFUSEE);
        }

        a.setCommentaire(request.commentaire() == null || request.commentaire().isBlank() ? null : request.commentaire().trim());
        a.setDateDecision(maintenant());
        reservationRepository.save(reservation);
        autorisationRepository.save(a);
        emailService.notifierIssue(a);
        if (reservation.getStatut() == StatutReservation.CONFIRMEE) {
            reservationNotificationService.reservationConfirmee(reservation);
        }
        return toResponse(a);
    }

    @Override
    @Transactional
    public void creerAutorisation(Reservation reservation, String emailParent) {
        AutorisationParentale autorisation = autorisationRepository.save(AutorisationParentale.builder()
                .emailParent(emailParent.trim())
                .token(UUID.randomUUID().toString())
                .tokenExpiration(maintenant().plusHours(expirationHeures))
                .reservation(reservation)
                .statut(StatutAutorisation.EN_ATTENTE)
                .dateCreation(maintenant())
                .build());
        emailService.envoyerDemande(autorisation);
    }

    @Override
    @Transactional
    public void cloreSiEnAttente(Reservation reservation) {
        autorisationRepository.findByReservationId(reservation.getId())
                .filter(a -> a.getStatut() == StatutAutorisation.EN_ATTENTE)
                .ifPresent(a -> {
                    a.setStatut(StatutAutorisation.ANNULEE);
                    a.setDateDecision(maintenant());
                    autorisationRepository.save(a);
                });
    }

    @Override
    @Transactional(readOnly = true)
    public List<AutorisationHistoriqueResponse> historiqueEleve(String emailEleve) {
        User user = userRepository.findByEmail(emailEleve)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable"));
        return autorisationRepository.findHistoriqueByUserId(user.getId()).stream().map(this::toHistorique).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<AutorisationHistoriqueResponse> historiqueComplet() {
        return autorisationRepository.findHistorique().stream().map(this::toHistorique).toList();
    }

    @Override
    @Transactional
    public void traiterEcheances() {
        LocalDateTime maintenant = maintenant();
        for (AutorisationParentale a : autorisationRepository.findEnAttenteExpirees(maintenant)) {
            expirer(a);
        }
        for (AutorisationParentale a : autorisationRepository.findRappelsAEnvoyer(maintenant.minusHours(rappelHeures), maintenant)) {
            a.setDateRappel(maintenant);
            autorisationRepository.save(a);
            emailService.envoyerRappel(a);
        }
    }

    /** Demande toujours en attente mais dont le délai est dépassé. */
    private boolean estEchue(AutorisationParentale a) {
        return a.getStatut() == StatutAutorisation.EN_ATTENTE && maintenant().isAfter(a.getTokenExpiration());
    }

    /** Expire la demande, libère le créneau et prévient l'élève et le parent. */
    private void expirer(AutorisationParentale a) {
        a.setStatut(StatutAutorisation.EXPIREE);
        a.getReservation().setStatut(StatutReservation.ANNULEE);
        reservationRepository.save(a.getReservation());
        autorisationRepository.save(a);
        log.info("Autorisation {} expirée, réservation {} annulée", a.getId(), a.getReservation().getId());
        emailService.notifierIssue(a);
    }

    private LocalDateTime maintenant() {
        return LocalDateTime.now(clock);
    }

    private AutorisationParentaleResponse toResponse(AutorisationParentale a) {
        Reservation r = a.getReservation();
        return new AutorisationParentaleResponse(
                a.getToken(),
                a.getStatut().name(),
                a.getStatut() == StatutAutorisation.EXPIREE || estEchue(a),
                r.getUser().getNom(),
                r.getUser().getPrenom(),
                r.getUser().getEmail(),
                r.getSalle().getNom(),
                r.getDateDebut().format(DATE),
                r.getDateDebut().format(HH_MM),
                r.getDateFin().format(HH_MM),
                r.getTypeReservation().name(),
                a.getEmailParent(),
                a.getTokenExpiration().format(ISO_FMT),
                a.getDateDecision() != null ? a.getDateDecision().format(ISO_FMT) : null,
                a.getCommentaire());
    }

    private AutorisationHistoriqueResponse toHistorique(AutorisationParentale a) {
        Reservation r = a.getReservation();
        // Une demande échue pas encore traitée par la tâche planifiée est déjà présentée comme expirée
        String statut = estEchue(a) ? StatutAutorisation.EXPIREE.name() : a.getStatut().name();
        String statutReservation = estEchue(a) ? StatutReservation.ANNULEE.name() : r.getStatut().name();
        return new AutorisationHistoriqueResponse(
                a.getId(),
                r.getUser().getNom(),
                r.getUser().getPrenom(),
                r.getSalle().getNom(),
                r.getDateDebut().format(DATE),
                r.getDateDebut().format(HH_MM),
                r.getDateFin().format(HH_MM),
                a.getDateCreation().format(ISO_FMT),
                a.getDateDecision() != null ? a.getDateDecision().format(ISO_FMT) : null,
                a.getTokenExpiration().format(ISO_FMT),
                statut,
                statutReservation,
                a.getCommentaire());
    }

    @Override
    @Transactional
    public List<ParentDemandeResponse> demandesDuParent(String emailParent) {
        return autorisationRepository.findByEmailParent(emailParent).stream().map(this::toParentDemande).toList();
    }

    @Override
    @Transactional
    public ParentDemandeResponse decisionDuParent(Long id, String emailParent, DecisionAutorisationRequest request) {
        AutorisationParentale a = autorisationRepository.findById(id)
                .filter(x -> x.getEmailParent().equalsIgnoreCase(emailParent.trim()))
                .orElseThrow(() -> new ResourceNotFoundException("Demande d'autorisation introuvable"));
        prendreDecision(a.getToken(), request);
        return toParentDemande(autorisationRepository.findByToken(a.getToken()).orElseThrow());
    }

    private ParentDemandeResponse toParentDemande(AutorisationParentale a) {
        Reservation r = a.getReservation();
        boolean echue = estEchue(a);
        return new ParentDemandeResponse(
                a.getId(),
                r.getUser().getNom(),
                r.getUser().getPrenom(),
                r.getUser().getEmail(),
                r.getSalle().getNom(),
                r.getDateDebut().format(DATE),
                r.getDateDebut().format(HH_MM),
                r.getDateFin().format(HH_MM),
                r.getTypeReservation().name(),
                echue ? StatutAutorisation.EXPIREE.name() : a.getStatut().name(),
                echue ? StatutReservation.ANNULEE.name() : r.getStatut().name(),
                a.getStatut() == StatutAutorisation.EN_ATTENTE && !echue,
                a.getDateCreation().format(ISO_FMT),
                a.getDateDecision() != null ? a.getDateDecision().format(ISO_FMT) : null,
                a.getTokenExpiration().format(ISO_FMT),
                a.getCommentaire());
    }
}
