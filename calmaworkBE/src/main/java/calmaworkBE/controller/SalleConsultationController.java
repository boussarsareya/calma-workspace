package calmaworkBE.controller;

import calmaworkBE.dto.SalleDetailResponse;
import calmaworkBE.dto.SalleResponse;
import calmaworkBE.service.interfaces.SalleConsultationService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Consultation des salles (US07), ouverte à tout utilisateur authentifié (règle anyRequest().authenticated()
 * de SecurityConfig : 401 sans token). La gestion du parc reste sous /api/gerant (GerantSalleController).
 */
@RestController
@RequestMapping("/api/salles")
@RequiredArgsConstructor
public class SalleConsultationController {

    private final SalleConsultationService consultationService;

    /** Salles actives triées par nom ; les salles désactivées sont masquées. */
    @GetMapping
    public List<SalleResponse> list() {
        return consultationService.listSallesActives();
    }

    /** Détail d'une salle active avec les règles de réservation de son type. 404 si inexistante ou désactivée. */
    @GetMapping("/{id:\\d+}")
    public SalleDetailResponse get(@PathVariable Long id) {
        return consultationService.getSalleActive(id);
    }
}
