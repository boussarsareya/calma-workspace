package calmaworkBE.service.interfaces;

import calmaworkBE.dto.EnregistrerPaiementRequest;
import calmaworkBE.dto.PaiementHistoriqueResponse;
import calmaworkBE.dto.PaiementResponse;
import calmaworkBE.dto.RecuResponse;
import calmaworkBE.dto.ReservationAEncaisserResponse;
import calmaworkBE.dto.ReservationImpayeeResponse;

import java.util.List;

public interface PaiementService {

    /** US16 : enregistre le paiement d'une réservation et marque celle-ci PAYE. */
    PaiementResponse enregistrerPaiement(String emailAgent, EnregistrerPaiementRequest request);

    /** US16 : liste des réservations non annulées en attente de paiement. */
    List<ReservationAEncaisserResponse> listReservationsAEncaisser();

    /** US17 : données structurées d'un reçu (JSON). */
    RecuResponse getRecu(Long paiementId);

    /** US20 : réservations non annulées en attente de paiement, enrichies pour la relance. */
    List<ReservationImpayeeResponse> listImpayees();

    /** US17 : historique de tous les paiements enregistrés (ordre anti-chronologique). */
    List<PaiementHistoriqueResponse> listHistorique();
}
