package calmaworkBE.service.impl;

import calmaworkBE.dao.PaiementRepository;
import calmaworkBE.dao.ReservationRepository;
import calmaworkBE.dao.UserRepository;
import calmaworkBE.dto.EnregistrerPaiementRequest;
import calmaworkBE.dto.PaiementHistoriqueResponse;
import calmaworkBE.dto.PaiementResponse;
import calmaworkBE.dto.RecuResponse;
import calmaworkBE.dto.ReservationAEncaisserResponse;
import calmaworkBE.dto.ReservationImpayeeResponse;
import calmaworkBE.entities.Paiement;
import calmaworkBE.entities.Reservation;
import calmaworkBE.entities.User;
import calmaworkBE.entities.enums.ModePaiement;
import calmaworkBE.entities.enums.StatutPaiement;
import calmaworkBE.entities.enums.StatutReservation;
import calmaworkBE.exception.BusinessValidationException;
import calmaworkBE.service.interfaces.PaiementService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PaiementServiceImpl implements PaiementService {

    private final PaiementRepository paiementRepository;
    private final ReservationRepository reservationRepository;
    private final UserRepository userRepository;
    private final ReservationNotificationService reservationNotificationService;

    @Override
    @Transactional
    public PaiementResponse enregistrerPaiement(String emailAgent, EnregistrerPaiementRequest request) {
        if (request.modePaiement() == ModePaiement.EN_LIGNE) {
            throw new BusinessValidationException("modePaiement", "Le paiement en ligne n'est plus disponible.");
        }

        Reservation reservation = reservationRepository.findById(request.reservationId())
                .orElseThrow(() -> new BusinessValidationException("reservationId", "Réservation introuvable."));

        if (reservation.getStatut() == StatutReservation.ANNULEE) {
            throw new BusinessValidationException("reservationId", "Impossible d'encaisser une réservation annulée.");
        }
        if (reservation.getStatutPaiement() == StatutPaiement.PAYE) {
            throw new BusinessValidationException("reservationId", "Cette réservation a déjà été payée.");
        }
        if (reservation.getMontantTotal() == null) {
            throw new BusinessValidationException("reservationId", "Aucun montant calculé pour cette réservation.");
        }

        User agent = userRepository.findByEmail(emailAgent)
                .orElseThrow(() -> new BusinessValidationException("agent", "Agent introuvable."));

        Paiement paiement = Paiement.builder()
                .reservation(reservation)
                .agent(agent)
                .montant(reservation.getMontantTotal())
                .modePaiement(request.modePaiement())
                .datePaiement(LocalDateTime.now())
                .referenceRecu("TEMP")
                .build();

        paiement = paiementRepository.save(paiement);

        int annee = paiement.getDatePaiement().getYear();
        paiement.setReferenceRecu("REC-%d-%04d".formatted(annee, paiement.getId()));
        paiement = paiementRepository.save(paiement);

        reservation.setStatutPaiement(StatutPaiement.PAYE);
        reservationRepository.save(reservation);
        reservationNotificationService.paiementConfirme(reservation);

        String inscritNom = reservation.getUser() != null
                ? reservation.getUser().getPrenom() + " " + reservation.getUser().getNom()
                : "—";

        return new PaiementResponse(
                paiement.getId(),
                reservation.getId(),
                reservation.getSalle().getNom(),
                inscritNom,
                paiement.getMontant(),
                paiement.getModePaiement().name(),
                paiement.getDatePaiement().toString(),
                paiement.getReferenceRecu()
        );
    }

    @Override
    @Transactional(readOnly = true)
    public List<ReservationAEncaisserResponse> listReservationsAEncaisser() {
        return reservationRepository.findAEncaisser().stream()
                .map(r -> {
                    String inscritNom = r.getUser() != null
                            ? r.getUser().getPrenom() + " " + r.getUser().getNom()
                            : "—";
                    String inscritEmail = r.getUser() != null ? r.getUser().getEmail() : "—";
                    return new ReservationAEncaisserResponse(
                            r.getId(),
                            r.getSalle().getNom(),
                            r.getSalle().getType().name(),
                            r.getDateDebut().toLocalDate().toString(),
                            r.getDateDebut().toLocalTime().toString(),
                            r.getDateFin().toLocalTime().toString(),
                            inscritNom,
                            inscritEmail,
                            r.getMontantTotal(),
                            "TND"
                    );
                })
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ReservationImpayeeResponse> listImpayees() {
        return reservationRepository.findImpayees().stream()
                .map(r -> {
                    String nom    = r.getUser() != null ? r.getUser().getNom()    : "—";
                    String prenom = r.getUser() != null ? r.getUser().getPrenom() : "—";
                    String email  = r.getUser() != null ? r.getUser().getEmail()  : "—";
                    String profil = r.getUser() != null && r.getUser().getProfil() != null
                            ? r.getUser().getProfil().name() : null;
                    return new ReservationImpayeeResponse(
                            r.getId(),
                            r.getSalle().getNom(),
                            r.getSalle().getType().getLibelle(),
                            r.getDateDebut().toLocalDate().toString(),
                            r.getDateDebut().toLocalTime().toString(),
                            r.getDateFin().toLocalTime().toString(),
                            nom,
                            prenom,
                            email,
                            profil,
                            r.getMontantTotal(),
                            "TND"
                    );
                })
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public RecuResponse getRecu(Long paiementId) {
        Paiement p = paiementRepository.findByIdWithDetails(paiementId)
                .orElseThrow(() -> new BusinessValidationException("paiementId", "Paiement introuvable."));
        return toRecuResponse(p);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PaiementHistoriqueResponse> listHistorique() {
        return paiementRepository.findAllWithDetails().stream()
                .map(PaiementServiceImpl::toHistoriqueResponse)
                .toList();
    }

    private static RecuResponse toRecuResponse(Paiement p) {
        Reservation r = p.getReservation();
        User inscrit  = r.getUser();
        User agent    = p.getAgent();
        return new RecuResponse(
                p.getId(),
                p.getReferenceRecu(),
                p.getDatePaiement().toString(),
                p.getModePaiement().name(),
                agent.getPrenom() + " " + agent.getNom(),
                r.getId(),
                inscrit != null ? inscrit.getPrenom() + " " + inscrit.getNom() : "—",
                inscrit != null ? inscrit.getEmail() : "—",
                inscrit != null && inscrit.getProfil() != null ? inscrit.getProfil().name() : null,
                r.getSalle().getNom(),
                r.getSalle().getType().getLibelle(),
                r.getDateDebut().toLocalDate().toString(),
                r.getDateDebut().toLocalTime().toString(),
                r.getDateFin().toLocalTime().toString(),
                r.getTypeReservation(),
                r.getNombreParticipants(),
                p.getMontant(),
                "TND"
        );
    }

    private static PaiementHistoriqueResponse toHistoriqueResponse(Paiement p) {
        Reservation r    = p.getReservation();
        User inscrit      = r.getUser();
        return new PaiementHistoriqueResponse(
                p.getId(),
                p.getReferenceRecu(),
                p.getDatePaiement().toString(),
                p.getModePaiement().name(),
                r.getId(),
                r.getSalle().getNom(),
                inscrit != null ? inscrit.getPrenom() + " " + inscrit.getNom() : "—",
                inscrit != null ? inscrit.getEmail() : "—",
                p.getMontant(),
                "TND"
        );
    }
}
