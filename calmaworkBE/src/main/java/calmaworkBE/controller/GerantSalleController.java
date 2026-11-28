package calmaworkBE.controller;

import calmaworkBE.dto.EquipementResponse;
import calmaworkBE.dto.SalleRequest;
import calmaworkBE.dto.SalleResponse;
import calmaworkBE.dto.UpdateSalleStatusRequest;
import calmaworkBE.service.interfaces.SalleService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Gestion du parc de salles par le gérant (US04, US05). Double protection : règle d'URL /api/gerant/**
 * dans SecurityConfig et @PreAuthorize ici (403 pour tout autre rôle).
 */
@RestController
@RequestMapping("/api/gerant")
@PreAuthorize("hasRole('GERANT')")
@RequiredArgsConstructor
public class GerantSalleController {

    private final SalleService salleService;

    @GetMapping("/salles")
    public List<SalleResponse> list() {
        return salleService.listSalles();
    }

    @PostMapping("/salles")
    public ResponseEntity<SalleResponse> create(@Valid @RequestBody SalleRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(salleService.createSalle(request));
    }

    /** US05 : modification du nom, de la capacité, du type et des équipements. 400 / 404 / 409. */
    @PutMapping("/salles/{id}")
    public SalleResponse update(@PathVariable Long id, @Valid @RequestBody SalleRequest request) {
        return salleService.updateSalle(id, request);
    }

    /** US05 : activation / désactivation. */
    @PatchMapping("/salles/{id}/status")
    public SalleResponse updateStatus(@PathVariable Long id, @Valid @RequestBody UpdateSalleStatusRequest request) {
        return salleService.setActif(id, request.actif());
    }

    /** US05 : suppression contrôlée. 204, 404, ou 409 si des réservations sont liées. */
    @DeleteMapping("/salles/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        salleService.deleteSalle(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/equipements")
    public List<EquipementResponse> listEquipements() {
        return salleService.listEquipements();
    }
}
