package io.github.mullet.admin.session;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import org.eclipse.microprofile.jwt.JsonWebToken;
import org.junit.jupiter.api.Test;

import io.github.mullet.admin.session.SessionExpiration.Kind;

class SessionClockTest {
    private static final Instant NOW = Instant.ofEpochSecond(1000);
    private final AuthenticationExpirationProvider provider = new AuthenticationExpirationProvider();

    @Test
    void basicUsesTheServletLimitAndRespectsUnlimitedSessions() {
        assertEquals(NOW.plusSeconds(300), SessionClock.earliest(NOW, 300, Optional.empty()).orElseThrow().at());
        assertTrue(SessionClock.earliest(NOW, -1, Optional.empty()).isEmpty());
    }

    @Test
    void earliestLimitWinsAndFixedExpiryWinsTies() {
        var fixed = new SessionExpiration(NOW.plusSeconds(120), Kind.FIXED);
        assertEquals(fixed, SessionClock.earliest(NOW, 120, Optional.of(fixed)).orElseThrow());
        assertEquals(fixed, SessionClock.earliest(NOW, 600, Optional.of(fixed)).orElseThrow());
        assertEquals(NOW.plusSeconds(60), SessionClock.earliest(NOW, 60, Optional.of(fixed)).orElseThrow().at());
    }

    @Test
    void formEstimatesAllowForCookieAge() {
        var lifetime = Duration.ofMinutes(10);
        assertEquals(NOW.plusSeconds(540), AuthenticationExpirationProvider
                .formDeadline(NOW, lifetime, Duration.ofMinutes(1)).orElseThrow().at());
        assertTrue(AuthenticationExpirationProvider.formDeadline(NOW, lifetime, lifetime).isEmpty());
    }

    @Test
    void refreshableTokensAreNeverHardDeadlines() {
        provider.expirationClaim = Optional.empty();
        var token = new Claims(Map.of("exp", 1200L));
        assertEquals(Kind.FIXED, provider.oidc(token).orElseThrow().kind());
        provider.refresh = true;
        provider.refreshSkew = Optional.empty();
        assertTrue(provider.oidc(token).isEmpty());
        provider.refreshSkew = Optional.of(Duration.ofMinutes(1));
        assertEquals(Kind.REFRESH, provider.oidc(token).orElseThrow().kind());
    }

    @Test
    void issuerSpecificClaimMustBeANumericDate() {
        provider.expirationClaim = Optional.of("session_end");
        provider.refresh = true;
        provider.refreshSkew = Optional.empty();
        var claims = new Claims(Map.of("session_end", 1500L, "exp", 1100L));
        assertEquals(new SessionExpiration(Instant.ofEpochSecond(1500), Kind.FIXED),
                provider.oidc(claims).orElseThrow());
        assertTrue(provider.oidc(new Claims(Map.of("session_end", "invalid"))).isEmpty());
    }

    private record Claims(Map<String, Object> values) implements JsonWebToken {
        @Override
        public String getName() {
            return "test";
        }

        @Override
        public Set<String> getClaimNames() {
            return values.keySet();
        }

        @Override
        @SuppressWarnings("unchecked")
        public <T> T getClaim(String name) {
            return (T) values.get(name);
        }
    }
}
