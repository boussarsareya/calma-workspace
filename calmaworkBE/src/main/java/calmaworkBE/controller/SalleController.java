package calmaworkBE.controller;

import calmaworkBE.dto.CreneauxValidesResponse;
import calmaworkBE.dto.DisponibilitesJourResponse;
import calmaworkBE.dto.SalleResponse;
import calmaworkBE.service.interfaces.CreneauService;
import calmaworkBE.service.interfaces.SalleService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Catalogue des salles réservables, en lecture pour tout utilisateur connecté (point d'entrée de US09). */
@RestController
@RequestMapping("/api/salles")
@RequiredArgsConstructor
public class SalleController {

    private final SalleService salleService;
    private final CreneauService creneauService;

    /** Salles actives uniquement, par nom. */
    @GetMapping
    public List<SalleResponse> listActives() {
        return salleService.listSallesActives();
    }

    /**
     * US13 : créneaux réservables et conformes aux règles pour une date (« YYYY-MM-DD »), réservé aux inscrits.
     * 400 si la salle est désactivée, la date invalide ou passée, ou si participants dépasse la capacité ; 404 si
     * la salle n'existe pas.
     */
    @GetMapping("/{id}/creneaux-valides")
    @PreAuthorize("hasRole('INSCRIT')")
    public CreneauxValidesResponse creneauxValides(@PathVariable Long id, @RequestParam String date,
                                                   @RequestParam(defaultValue = "1") int participants) {
        return creneauService.creneauxValides(id, date, participants);
    }

    /**
     * US08 : disponibilité de toutes les salles actives pour une date (« YYYY-MM-DD »), pour la frise de la recherche
     * de salles. Réservé aux inscrits ; 400 si la date est invalide ou passée.
     */
    @GetMapping("/disponibilites")
    @PreAuthorize("hasRole('INSCRIT')")
    public DisponibilitesJourResponse disponibilites(@RequestParam String date) {
        return creneauService.disponibilitesDuJour(date);
    }
}
