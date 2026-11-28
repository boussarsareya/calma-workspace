package tn.isims.calma.auth;

public class EmailAlreadyUsedException extends RuntimeException {
	public EmailAlreadyUsedException() {
		super("Cette adresse email est déjà utilisée");
	}
}