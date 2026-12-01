package calmaworkBE.controller;

import calmaworkBE.dto.SalleResponse;
import calmaworkBE.service.interfaces.SalleService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Catalogue des salles réservables, en lecture pour tout utilisateur connecté (point d'entrée de US09). */
@RestController
@RequestMapping("/api/salles")
@RequiredArgsConstructor
public class SalleController {

    private final SalleService salleService;

    /** Salles actives uniquement, par nom. */
    @GetMapping
    public List<SalleResponse> listActives() {
        return salleService.listSallesActives();
    }
}
