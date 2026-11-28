package tn.isims.calma.user;

public enum UserRole {
	ETUDIANT,
	ELEVE_SECONDAIRE,
	DEVELOPPEUR,
	ENTREPRENEUR,
	GERANT,
	AGENT_SUIVI,
	AGENT_PAIEMENT;

	public boolean isSelfAssignable() {
		return switch (this) {
			case ETUDIANT, ELEVE_SECONDAIRE, DEVELOPPEUR, ENTREPRENEUR -> true;
			default -> false;
		};
	}
}