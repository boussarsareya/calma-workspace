package calmaworkBE.service.impl;

import calmaworkBE.service.interfaces.TokenBlacklistService;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Liste noire en mémoire. Limite connue : elle est perdue au redémarrage et non partagée entre
 * plusieurs instances ; pour la production, la remplacer par Redis ou une table (même interface).
 */
@Service
public class InMemoryTokenBlacklistService implements TokenBlacklistService {

    private final Map<String, Instant> revoked = new ConcurrentHashMap<>();
    private final Clock clock;

    public InMemoryTokenBlacklistService(Clock clock) {
        this.clock = clock;
    }

    @Override
    public void blacklist(String jti, Instant expiresAt) {
        revoked.put(jti, expiresAt);
    }

    @Override
    public boolean isBlacklisted(String jti) {
        return revoked.containsKey(jti);
    }

    @Override
    @Scheduled(fixedDelayString = "${calma.jwt.blacklist-cleanup-ms:600000}")
    public int purgeExpired() {
        Instant now = clock.instant();
        int before = revoked.size();
        revoked.values().removeIf(expiresAt -> !expiresAt.isAfter(now));
        return before - revoked.size();
    }
}
