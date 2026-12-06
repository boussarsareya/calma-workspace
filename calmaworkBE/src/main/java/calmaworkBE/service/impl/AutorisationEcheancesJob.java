package calmaworkBE.service.impl;

import calmaworkBE.service.interfaces.AutorisationParentaleService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** US2 : rappel au parent et expiration automatique des demandes d'autorisation sans réponse. */
@Component
@RequiredArgsConstructor
public class AutorisationEcheancesJob {

    private final AutorisationParentaleService autorisationService;

    @Scheduled(fixedDelayString = "${calma.autorisation.verification-ms:300000}", initialDelay = 60000)
    public void executer() {
        autorisationService.traiterEcheances();
    }
}
