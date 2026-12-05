package calmaworkBE.service.impl;

import calmaworkBE.entities.Reservation;
import calmaworkBE.exception.BusinessValidationException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.ZoneId;
import java.util.Base64;

@Service
public class CheckInQrTokenService {

    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private final byte[] signingKey;
    private final Clock clock;

    public CheckInQrTokenService(
            @Value("${calma.checkin.qr-secret:${calma.jwt.secret}}") String secret,
            Clock clock) {
        try {
            this.signingKey = MessageDigest.getInstance("SHA-256")
                    .digest(("calma-checkin-v1:" + secret).getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 n'est pas disponible", e);
        }
        this.clock = clock;
    }

    public String tokenFor(Reservation reservation, int validHoursAfterEnd) {
        long expiresAt = reservation.getDateFin().plusHours(validHoursAfterEnd)
                .atZone(ZoneId.systemDefault()).toEpochSecond();
        String payload = reservation.getId() + ":" + expiresAt;
        String encodedPayload = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        return encodedPayload + "." + Base64.getUrlEncoder().withoutPadding()
                .encodeToString(sign(encodedPayload));
    }

    public long reservationIdFrom(String token) {
        try {
            String[] parts = token.split("\\.", -1);
            if (parts.length != 2) {
                throw invalidToken();
            }
            byte[] suppliedSignature = Base64.getUrlDecoder().decode(parts[1]);
            if (!MessageDigest.isEqual(sign(parts[0]), suppliedSignature)) {
                throw invalidToken();
            }
            String payload = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
            String[] claims = payload.split(":", -1);
            if (claims.length != 2) {
                throw invalidToken();
            }
            long reservationId = Long.parseLong(claims[0]);
            long expiresAt = Long.parseLong(claims[1]);
            if (reservationId <= 0 || clock.instant().getEpochSecond() > expiresAt) {
                throw invalidToken();
            }
            return reservationId;
        } catch (IllegalArgumentException e) {
            throw invalidToken();
        }
    }

    private byte[] sign(String value) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(new SecretKeySpec(signingKey, HMAC_ALGORITHM));
            return mac.doFinal(value.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new IllegalStateException("Impossible de signer le QR Code", e);
        }
    }

    private static BusinessValidationException invalidToken() {
        return new BusinessValidationException("qrCode", "QR Code invalide ou expiré.");
    }
}
