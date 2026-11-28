package calmaworkBE.dto;

import jakarta.validation.constraints.NotBlank;

/** Pas de contrôle de format ni de longueur ici : on ne donne aucun indice sur les règles de mot de passe. */
public record LoginRequest(
        @NotBlank(message = "L'email est obligatoire")
        String email,

        @NotBlank(message = "Le mot de passe est obligatoire")
        String motDePasse
) {
}
