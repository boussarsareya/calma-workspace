package calmaworkBE.controller;

import calmaworkBE.dto.SalleResponse;
import calmaworkBE.dto.TarifResponse;
import calmaworkBE.service.interfaces.SalleService;
import calmaworkBE.service.interfaces.TarifService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Données de salles et tarifs sans informations personnelles, utilisées par la vitrine publique. */
@RestController
@RequestMapping("/api/public")
@RequiredArgsConstructor
public class PublicCatalogueController {

    private final SalleService salleService;
    private final TarifService tarifService;

    @GetMapping("/salles")
    public List<SalleResponse> listSalles() {
        return salleService.listSallesActives();
    }

    @GetMapping("/tarifs")
    public List<TarifResponse> listTarifs() {
        return tarifService.listTarifs();
    }
}
