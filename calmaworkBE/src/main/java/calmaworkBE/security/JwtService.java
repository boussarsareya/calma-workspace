package calmaworkBE.security;

import calmaworkBE.entities.User;
import calmaworkBE.entities.enums.Role;
import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jose.crypto.MACVerifier;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.text.ParseException;
import java.time.Clock;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;

/**
 * Émission et validation des JWT (HS256). Claims minimaux : sub (email), role, jti, exp.
 */
@Service
public class JwtService {

    static final String ROLE_CLAIM = "role";
    private static final int MIN_SECRET_BYTES = 32; // HS256 exige 256 bits

    private final byte[] secret;
    private final long expirationMs;
    private final Clock clock;

    public JwtService(@Value("${calma.jwt.secret}") String secret,
                      @Value("${calma.jwt.expiration-ms:3600000}") long expirationMs,
                      Clock clock) {
        byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < MIN_SECRET_BYTES) {
            throw new IllegalStateException(
                    "calma.jwt.secret (variable JWT_SECRET) doit contenir au moins " + MIN_SECRET_BYTES + " caractères");
        }
        if (expirationMs <= 0) {
            throw new IllegalStateException("calma.jwt.expiration-ms doit être strictement positif");
        }
        this.secret = bytes;
        this.expirationMs = expirationMs;
        this.clock = clock;
    }

    public record IssuedToken(String value, String jti, Instant expiresAt) {
    }

    public record TokenClaims(String subject, Role role, String jti, Instant expiresAt) {
    }

    public IssuedToken generate(User user) {
        Instant expiresAt = clock.instant().plusMillis(expirationMs);
        String jti = UUID.randomUUID().toString();
        JWTClaimsSet claims = new JWTClaimsSet.Builder()
                .subject(user.getEmail())
                .claim(ROLE_CLAIM, user.getRole().name())
                .jwtID(jti)
                .expirationTime(Date.from(expiresAt))
                .build();
        try {
            SignedJWT jwt = new SignedJWT(new JWSHeader(JWSAlgorithm.HS256), claims);
            jwt.sign(new MACSigner(secret));
            return new IssuedToken(jwt.serialize(), jti, expiresAt);
        } catch (JOSEException e) {
            throw new IllegalStateException("Impossible de signer le token", e);
        }
    }

    /** Valide la signature, l'algorithme, l'expiration et la présence des claims. */
    public TokenClaims parse(String token) {
        try {
            SignedJWT jwt = SignedJWT.parse(token);
            if (!JWSAlgorithm.HS256.equals(jwt.getHeader().getAlgorithm())) {
                throw new InvalidTokenException("Algorithme de signature non accepté");
            }
            if (!jwt.verify(new MACVerifier(secret))) {
                throw new InvalidTokenException("Signature invalide");
            }
            JWTClaimsSet claims = jwt.getJWTClaimsSet();
            Date exp = claims.getExpirationTime();
            String subject = claims.getSubject();
            String jti = claims.getJWTID();
            String role = claims.getStringClaim(ROLE_CLAIM);
            if (exp == null || subject == null || jti == null || role == null) {
                throw new InvalidTokenException("Claims manquants");
            }
            Instant expiresAt = exp.toInstant();
            if (!expiresAt.isAfter(clock.instant())) {
                throw new InvalidTokenException("Token expiré");
            }
            return new TokenClaims(subject, Role.valueOf(role), jti, expiresAt);
        } catch (ParseException | JOSEException | IllegalArgumentException e) {
            // IllegalArgumentException : rôle inconnu de cette version de l'application
            throw new InvalidTokenException("Token invalide", e);
        }
    }

    public long expiresInSeconds() {
        return expirationMs / 1000;
    }
}
