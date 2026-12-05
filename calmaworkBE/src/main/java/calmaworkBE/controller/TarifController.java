package calmaworkBE.controller;

import calmaworkBE.dto.TarifRequest;
import calmaworkBE.dto.TarifResponse;
import calmaworkBE.entities.enums.TypeSalle;
import calmaworkBE.service.interfaces.TarifService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Tarification par type de salle (US14). Lecture : tout utilisateur authentifié. Écriture : gérant uniquement
 * (403 sinon), protégée aussi dans SecurityConfig. Type de salle inconnu dans l'URL : 400.
 */
@RestController
@RequestMapping("/api/tarifs")
@RequiredArgsConstructor
public class TarifController {

    private final TarifService tarifService;

    @GetMapping
    public List<TarifResponse> list() {
        return tarifService.listTarifs();
    }

    @GetMapping("/{typeSalle}")
    public TarifResponse get(@PathVariable TypeSalle typeSalle) {
        return tarifService.getTarif(typeSalle);
    }

    /** Upsert : 201 si le tarif est créé, 200 s'il est mis à jour ; 400 si invalide. */
    @PutMapping("/{typeSalle}")
    @PreAuthorize("hasRole('GERANT')")
    public ResponseEntity<TarifResponse> upsert(@PathVariable TypeSalle typeSalle,
                                                @Valid @RequestBody TarifRequest request) {
        TarifService.TarifEnregistre resultat = tarifService.upsertTarif(typeSalle, request);
        return ResponseEntity.status(resultat.cree() ? HttpStatus.CREATED : HttpStatus.OK).body(resultat.tarif());
    }
}
