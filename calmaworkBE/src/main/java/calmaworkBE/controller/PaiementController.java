package calmaworkBE.controller;

import calmaworkBE.dto.EnregistrerPaiementRequest;
import calmaworkBE.dto.PaiementHistoriqueResponse;
import calmaworkBE.dto.PaiementResponse;
import calmaworkBE.dto.RecuResponse;
import calmaworkBE.dto.ReservationAEncaisserResponse;
import calmaworkBE.dto.ReservationImpayeeResponse;
import calmaworkBE.security.AuthenticatedUser;
import calmaworkBE.service.PdfRecuService;
import calmaworkBE.service.interfaces.PaiementService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * US16 : enregistrement d'un paiement et liste des réservations à encaisser.
 * Réservé au rôle AGENT_PAIEMENT (règle d'URL dans SecurityConfig + @PreAuthorize).
 */
@RestController
@RequestMapping("/api/paiements")
@PreAuthorize("hasRole('AGENT_PAIEMENT')")
@RequiredArgsConstructor
public class PaiementController {

    private final PaiementService paiementService;
    private final PdfRecuService pdfRecuService;

    /** 201 avec le reçu ; 400 si déjà payée, annulée ou sans montant. */
    @PostMapping
    public ResponseEntity<PaiementResponse> enregistrer(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody EnregistrerPaiementRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(paiementService.enregistrerPaiement(user.email(), request));
    }

    /** Liste des réservations non annulées en attente de paiement, triées par date croissante. */
    @GetMapping("/a-encaisser")
    public List<ReservationAEncaisserResponse> aEncaisser() {
        return paiementService.listReservationsAEncaisser();
    }

    /** US20 : réservations non annulées en attente de paiement (relance). Accessible aussi au gérant. */
    @GetMapping("/impayees")
    @PreAuthorize("hasAnyRole('AGENT_PAIEMENT', 'GERANT')")
    public List<ReservationImpayeeResponse> impayees() {
        return paiementService.listImpayees();
    }

    /** US17 : données JSON du reçu d'un paiement. */
    @GetMapping("/{id}/recu")
    public RecuResponse getRecu(@PathVariable Long id) {
        return paiementService.getRecu(id);
    }

    /** US17 : reçu en PDF téléchargeable. */
    @GetMapping("/{id}/recu/pdf")
    public ResponseEntity<byte[]> getRecuPdf(@PathVariable Long id) {
        RecuResponse recu = paiementService.getRecu(id);
        byte[] pdf = pdfRecuService.generer(recu);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_PDF_VALUE)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + recu.referenceRecu() + ".pdf\"")
                .body(pdf);
    }

    /** US17 : historique de tous les paiements (ordre anti-chronologique). */
    @GetMapping("/historique")
    public List<PaiementHistoriqueResponse> historique() {
        return paiementService.listHistorique();
    }
}
