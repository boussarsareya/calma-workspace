package calmaworkBE.service.interfaces;

import java.time.Instant;

/** Liste noire des identifiants de token (jti) révoqués par une déconnexion. */
public interface TokenBlacklistService {

    /** Révoque le token jusqu'à son expiration naturelle (ensuite il serait refusé de toute façon). */
    void blacklist(String jti, Instant expiresAt);

    boolean isBlacklisted(String jti);

    /** Supprime les entrées dont le token est expiré ; renvoie le nombre d'entrées supprimées. */
    int purgeExpired();
}
