package calmaworkBE.controller;

import calmaworkBE.dto.PlanningRequest;
import calmaworkBE.dto.PlanningResponse;
import calmaworkBE.dto.RechercheDisponibiliteRequest;
import calmaworkBE.dto.SalleDetailResponse;
import calmaworkBE.dto.SalleResponse;
import calmaworkBE.service.interfaces.SalleConsultationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Consultation des salles (US07) et recherche de disponibilités (US08), ouvertes à tout utilisateur authentifié (règle anyRequest().authenticated()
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

    /**
     * US08 : salles disponibles, ex. {@code ?date=2026-12-03&heureDebut=09:00&heureFin=11:00&nombrePersonnes=4}.
     * 200 avec une liste éventuellement vide ; 400 (erreurs par champ) si les critères sont invalides.
     */
    @GetMapping("/disponibles")
    public List<SalleResponse> disponibles(@Valid @ModelAttribute RechercheDisponibiliteRequest criteres) {
        return consultationService.rechercherDisponibles(criteres);
    }

    /**
     * US08 (calendrier) : planning du jour, ex. {@code ?date=2026-12-03&nombrePersonnes=4&type=SALLE_REUNION}.
     * 400 (erreurs par champ) si la date est invalide ou passée.
     */
    @GetMapping("/planning")
    public PlanningResponse planning(@Valid @ModelAttribute PlanningRequest criteres) {
        return consultationService.planning(criteres);
    }
}
