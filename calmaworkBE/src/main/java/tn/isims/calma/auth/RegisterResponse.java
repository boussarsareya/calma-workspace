package tn.isims.calma.auth;

import java.time.Instant;

import tn.isims.calma.user.User;
import tn.isims.calma.user.UserRole;

public record RegisterResponse(Long id, String firstName, String lastName, String email, UserRole role,
		String message, Instant createdAt) {
	public static RegisterResponse from(User user) {
		return new RegisterResponse(user.getId(), user.getFirstName(), user.getLastName(), user.getEmail(),
				user.getRole(), "Compte créé avec succès", user.getCreatedAt());
	}
}