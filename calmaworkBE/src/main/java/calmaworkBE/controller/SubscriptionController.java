package calmaworkBE.controller;

import calmaworkBE.dto.SubscriptionRequest;
import calmaworkBE.dto.SubscriptionPlanResponse;
import calmaworkBE.dto.UserSubscriptionResponse;
import calmaworkBE.security.AuthenticatedUser;
import calmaworkBE.service.PdfRecuService;
import calmaworkBE.service.impl.SubscriptionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/abonnements")
@PreAuthorize("hasRole('INSCRIT')")
@RequiredArgsConstructor
public class SubscriptionController {
    private final SubscriptionService subscriptionService;
    private final PdfRecuService pdfRecuService;

    @GetMapping("/offres")
    public List<SubscriptionPlanResponse> offres() {
        return subscriptionService.offres();
    }

    @GetMapping("/me")
    public List<UserSubscriptionResponse> mesAbonnements(@AuthenticationPrincipal AuthenticatedUser user) {
        return subscriptionService.abonnementsUtilisateur(user.email());
    }

    @PostMapping("/me")
    @ResponseStatus(HttpStatus.CREATED)
    public UserSubscriptionResponse souscrire(@AuthenticationPrincipal AuthenticatedUser user,
                                              @Valid @RequestBody SubscriptionRequest request) {
        return subscriptionService.demanderSouscription(user.email(), request.planId());
    }

    @PostMapping("/me/{id}/annuler")
    public UserSubscriptionResponse annuler(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long id) {
        return subscriptionService.annuler(user.email(), id);
    }

    @PostMapping("/me/{id}/renouveler")
    @ResponseStatus(HttpStatus.CREATED)
    public UserSubscriptionResponse renouveler(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long id) {
        return subscriptionService.demanderRenouvellement(user.email(), id);
    }

    @GetMapping("/me/paiements/{paymentId}/recu/pdf")
    public ResponseEntity<byte[]> telechargerRecu(@AuthenticationPrincipal AuthenticatedUser user,
                                                  @PathVariable Long paymentId) {
        var payment = subscriptionService.getReceiptPayment(user.email(), paymentId);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_PDF_VALUE)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + payment.getReference() + ".pdf\"")
                .body(pdfRecuService.genererRecuAbonnement(payment));
    }
}
