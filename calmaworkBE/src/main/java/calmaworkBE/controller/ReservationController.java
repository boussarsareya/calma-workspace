package calmaworkBE.controller;

import calmaworkBE.dto.CreateReservationRequest;
import calmaworkBE.dto.ReservationCreatedResponse;
import calmaworkBE.security.AuthenticatedUser;
import calmaworkBE.service.interfaces.ReservationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Réservation d'une salle (US09), réservée aux inscrits : 401 sans token, 403 pour un gérant ou un agent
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
}
