package calmaworkBE.controller;

import calmaworkBE.dto.CreateReservationRequest;
import calmaworkBE.dto.MesReservationsResponse;
import calmaworkBE.dto.ReservationCreatedResponse;
import calmaworkBE.dto.ReservationPreviewResponse;
import calmaworkBE.dto.ReservationResponse;
import calmaworkBE.dto.ValidationCreneauResponse;
import calmaworkBE.security.AuthenticatedUser;
import calmaworkBE.service.interfaces.ReservationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Réservation d'une salle (US09) et suivi de ses réservations (US12), réservés aux inscrits : 401 sans token, 403 pour un gérant ou un agent
 * (règle d'URL dans SecurityConfig + @PreAuthorize).
 */
@RestController
@RequestMapping("/api/reservations")
@PreAuthorize("hasRole('INSCRIT')")
@RequiredArgsConstructor
public class ReservationController {

    private final ReservationService reservationService;

    /** 201 avec message de confirmation et détail ; 400 si une règle n'est pas respectée ; 409 si le créneau est pris. */
    @PostMapping
    public ResponseEntity<ReservationCreatedResponse> create(@AuthenticationPrincipal AuthenticatedUser user,
                                                             @Valid @RequestBody CreateReservationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(reservationService.creerReservation(user.email(), request));
    }

    /** US15 : récapitulatif avec calcul du tarif le plus avantageux, sans créer de réservation. */
    @PostMapping("/preview")
    public ReservationPreviewResponse preview(@AuthenticationPrincipal AuthenticatedUser user,
                                              @Valid @RequestBody CreateReservationRequest request) {
        return reservationService.previewReservation(user.email(), request);
    }

    /** US13 : pré-validation d'un créneau (200 si réservable ; 400 / 409 comme la création), sans réservation. */
    @PostMapping("/validate-slot")
    public ValidationCreneauResponse validateSlot(@AuthenticationPrincipal AuthenticatedUser user,
                                                  @Valid @RequestBody CreateReservationRequest request) {
        return reservationService.validerCreneau(user.email(), request);
    }

    /** US12 : réservations de l'inscrit connecté uniquement, séparées en « à venir » et « passées ». */
    @GetMapping("/me")
    public MesReservationsResponse mesReservations(@AuthenticationPrincipal AuthenticatedUser user) {
        return reservationService.mesReservations(user.email());
    }

    /** US1 : annule une réservation de l'inscrit connecté. 404 si introuvable, 400 si déjà annulée ou passée. */
    @PatchMapping("/{id}/annuler")
    public ReservationResponse annuler(@AuthenticationPrincipal AuthenticatedUser user,
                                       @PathVariable Long id) {
        return reservationService.annuler(user.email(), id);
    }

    /** US1 : aperçu de la modification sans persistance. */
    @PostMapping("/{id}/preview-modification")
    public ReservationPreviewResponse previewModification(@AuthenticationPrincipal AuthenticatedUser user,
                                                          @PathVariable Long id,
                                                          @Valid @RequestBody CreateReservationRequest request) {
        return reservationService.previewModification(user.email(), id, request);
    }

    /** US1 : modifie une réservation de l'inscrit connecté. */
    @PatchMapping("/{id}")
    public ReservationResponse modifier(@AuthenticationPrincipal AuthenticatedUser user,
                                        @PathVariable Long id,
                                        @Valid @RequestBody CreateReservationRequest request) {
        return reservationService.modifier(user.email(), id, request);
    }
}
