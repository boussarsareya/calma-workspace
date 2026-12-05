package calmaworkBE.controller;

import calmaworkBE.dto.GerantReservationResponse;
import calmaworkBE.service.impl.ReservationServiceImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** US-gérant : consultation de toutes les réservations. 403 pour tout autre rôle. */
@RestController
@RequestMapping("/api/gerant/reservations")
@PreAuthorize("hasRole('GERANT')")
@RequiredArgsConstructor
public class GerantReservationController {

    private final ReservationServiceImpl reservationService;

    /** Toutes les réservations, les plus récentes d'abord. Filtrage client. */
    @GetMapping
    public List<GerantReservationResponse> list() {
        return reservationService.listPourGerant();
    }
}
