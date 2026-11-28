package tn.isims.calma.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import tn.isims.calma.user.UserRole;

public record RegisterRequest(
		@NotBlank(message = "Le prénom est obligatoire")
		@Size(max = 100, message = "Le prénom ne doit pas dépasser 100 caractères")
		String firstName,
		@NotBlank(message = "Le nom est obligatoire")
		@Size(max = 100, message = "Le nom ne doit pas dépasser 100 caractères")
		String lastName,
		@NotBlank(message = "L'email est obligatoire")
		@Email(message = "L'adresse email n'est pas valide")
		@Size(max = 254, message = "L'email ne doit pas dépasser 254 caractères")
		String email,
		@NotBlank(message = "Le mot de passe est obligatoire")
		@Size(min = 8, max = 72, message = "Le mot de passe doit contenir entre 8 et 72 caractères")
		String password,
		@NotNull(message = "Le profil est obligatoire")
		UserRole role) {
}