package calmaworkBE.service;

import calmaworkBE.service.impl.InMemoryTokenBlacklistService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;

class InMemoryTokenBlacklistServiceTest {

    private static final Instant NOW = Instant.parse("2026-01-15T10:00:00Z");

    @Test
    @DisplayName("Un jti révoqué est reconnu, un autre non")
    void blacklist_marksTokenAsRevoked() {
        var service = new InMemoryTokenBlacklistService(Clock.fixed(NOW, ZoneOffset.UTC));

        service.blacklist("jti-1", NOW.plus(Duration.ofHours(1)));

        assertThat(service.isBlacklisted("jti-1")).isTrue();
        assertThat(service.isBlacklisted("jti-2")).isFalse();
    }

    @Test
    @DisplayName("Le nettoyage supprime uniquement les entrées expirées")
    void purgeExpired_removesOnlyExpiredEntries() {
        var service = new InMemoryTokenBlacklistService(Clock.fixed(NOW, ZoneOffset.UTC));
        service.blacklist("expire", NOW.minusSeconds(1));
        service.blacklist("expire-maintenant", NOW);
        service.blacklist("valide", NOW.plusSeconds(60));

        int removed = service.purgeExpired();

        assertThat(removed).isEqualTo(2);
        assertThat(service.isBlacklisted("expire")).isFalse();
        assertThat(service.isBlacklisted("expire-maintenant")).isFalse();
        assertThat(service.isBlacklisted("valide")).isTrue();
    }
}
