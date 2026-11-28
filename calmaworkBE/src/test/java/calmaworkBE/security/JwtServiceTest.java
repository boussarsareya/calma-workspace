package calmaworkBE.security;

import calmaworkBE.entities.User;
import calmaworkBE.entities.enums.Role;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtServiceTest {

    private static final String SECRET = "un-secret-de-test-assez-long-pour-hs256-0123456789";
    private static final Instant NOW = Instant.parse("2026-01-15T10:00:00Z");

    private final Clock clock = Clock.fixed(NOW, ZoneOffset.UTC);
    private final JwtService jwtService = new JwtService(SECRET, 3_600_000, clock);

    private final User user = User.builder().id(1L).email("amine@example.com").role(Role.INSCRIT).build();

    @Test
    @DisplayName("Le token contient sujet, rôle, jti et expiration, et rien d'autre d'utile à un attaquant")
    void generateAndParse_roundTrip() {
        JwtService.IssuedToken token = jwtService.generate(user);

        JwtService.TokenClaims claims = jwtService.parse(token.value());

        assertThat(claims.subject()).isEqualTo("amine@example.com");
        assertThat(claims.role()).isEqualTo(Role.INSCRIT);
        assertThat(claims.jti()).isEqualTo(token.jti()).isNotBlank();
        assertThat(claims.expiresAt()).isEqualTo(NOW.plus(Duration.ofHours(1)));
    }

    @Test
    @DisplayName("Chaque token a un jti unique")
    void generate_uniqueJti() {
        assertThat(jwtService.generate(user).jti()).isNotEqualTo(jwtService.generate(user).jti());
    }

    @Test
    @DisplayName("Un token expiré est rejeté")
    void parse_rejectsExpiredToken() {
        String token = jwtService.generate(user).value();
        JwtService later = new JwtService(SECRET, 3_600_000, Clock.fixed(NOW.plus(Duration.ofHours(2)), ZoneOffset.UTC));

        assertThatThrownBy(() -> later.parse(token)).isInstanceOf(InvalidTokenException.class);
    }

    @Test
    @DisplayName("Un token signé avec un autre secret est rejeté")
    void parse_rejectsWrongSignature() {
        String token = new JwtService("un-autre-secret-de-test-tout-aussi-long-9876543210", 3_600_000, clock)
                .generate(user).value();

        assertThatThrownBy(() -> jwtService.parse(token)).isInstanceOf(InvalidTokenException.class);
    }

    @Test
    @DisplayName("Un token dont le contenu a été modifié est rejeté")
    void parse_rejectsTamperedPayload() {
        String[] parts = jwtService.generate(user).value().split("\\.");
        String forgedPayload = java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(
                ("{\"sub\":\"amine@example.com\",\"role\":\"GERANT\",\"jti\":\"x\",\"exp\":4102444800}").getBytes());

        assertThatThrownBy(() -> jwtService.parse(parts[0] + "." + forgedPayload + "." + parts[2]))
                .isInstanceOf(InvalidTokenException.class);
    }

    @Test
    @DisplayName("Un token non signé (alg=none) est rejeté")
    void parse_rejectsUnsignedToken() {
        java.util.Base64.Encoder enc = java.util.Base64.getUrlEncoder().withoutPadding();
        String header = enc.encodeToString("{\"alg\":\"none\"}".getBytes());
        String payload = enc.encodeToString(
                "{\"sub\":\"a@b.c\",\"role\":\"GERANT\",\"jti\":\"x\",\"exp\":4102444800}".getBytes());

        assertThatThrownBy(() -> jwtService.parse(header + "." + payload + "."))
                .isInstanceOf(InvalidTokenException.class);
    }

    @Test
    @DisplayName("Une chaîne quelconque est rejetée")
    void parse_rejectsGarbage() {
        assertThatThrownBy(() -> jwtService.parse("pas-un-jwt")).isInstanceOf(InvalidTokenException.class);
    }

    @Test
    @DisplayName("Un secret trop court est refusé au démarrage")
    void constructor_rejectsShortSecret() {
        assertThatThrownBy(() -> new JwtService("court", 3_600_000, clock))
                .isInstanceOf(IllegalStateException.class);
    }
}
