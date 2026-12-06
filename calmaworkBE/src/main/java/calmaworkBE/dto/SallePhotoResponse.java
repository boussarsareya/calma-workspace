package calmaworkBE.dto;

import java.time.LocalDateTime;

public record SallePhotoResponse(
        Long id,
        Long salleId,
        String url,
        String nomFichier,
        String typeMime,
        long tailleOctets,
        boolean principale,
        int ordreAffichage,
        LocalDateTime dateAjout
) {
}
