package io.github.mullet.admin.session;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.eclipse.microprofile.jwt.JsonWebToken;

import io.github.mullet.admin.session.SessionExpiration.Kind;

import io.quarkus.security.identity.SecurityIdentity;
import jakarta.annotation.Priority;
import jakarta.enterprise.context.RequestScoped;
import jakarta.enterprise.inject.Reserve;
import jakarta.inject.Inject;

/** Read only the authenticated principal and public configuration. No credential leaves Quarkus. */
@Priority(0)
@Reserve
@RequestScoped
public class AuthenticationExpirationProvider implements SessionExpirationProvider {
    @Inject
    SecurityIdentity identity;

    @ConfigProperty(name = "quarkus.http.auth.form.enabled", defaultValue = "false")
    boolean form;

    @ConfigProperty(name = "quarkus.http.auth.form.timeout", defaultValue = "30M")
    Duration formTimeout;

    @ConfigProperty(name = "quarkus.http.auth.form.new-cookie-interval", defaultValue = "1M")
    Duration cookieInterval;

    @ConfigProperty(name = "quarkus.http.auth.form.cookie-max-age")
    Optional<Duration> cookieMaxAge;

    @ConfigProperty(name = "quarkus.oidc.application-type", defaultValue = "service")
    String applicationType;

    @ConfigProperty(name = "quarkus.oidc.token.refresh-expired", defaultValue = "false")
    boolean refresh;

    @ConfigProperty(name = "quarkus.oidc.token.refresh-token-time-skew")
    Optional<Duration> refreshSkew;

    @ConfigProperty(name = "app.session.oidc-expiration-claim")
    Optional<String> expirationClaim;

    @Override
    public Optional<SessionExpiration> expiration(Instant now) {
        if (identity.isAnonymous()) {
            return Optional.empty();
        }
        if ("web-app".equalsIgnoreCase(applicationType) && identity.getPrincipal() instanceof JsonWebToken id) {
            return oidc(id);
        }
        if (form) {
            Duration lifetime = cookieMaxAge.filter(age -> age.compareTo(formTimeout) < 0).orElse(formTimeout);
            return formDeadline(now, lifetime, cookieInterval);
        }
        // Basic credentials have no application-visible expiry.
        return Optional.empty();
    }

    static Optional<SessionExpiration> formDeadline(Instant now, Duration lifetime, Duration interval) {
        // The encrypted cookie may already be one renewal interval old. Avoid predicting
        // an extension when the cookie cannot be renewed within its own lifetime.
        if (interval.compareTo(lifetime) >= 0) {
            return Optional.empty();
        }
        return Optional.of(new SessionExpiration(now.plus(lifetime.minus(interval)), Kind.RENEWABLE));
    }

    Optional<SessionExpiration> oidc(JsonWebToken id) {
        Optional<SessionExpiration> absolute = expirationClaim.flatMap(name -> deadline(id.getClaim(name), Kind.FIXED));
        if (refresh) {
            // A known session boundary takes priority over optional token maintenance.
            // Without proactive refresh an early request cannot renew the ID token.
            if (absolute.isPresent() || refreshSkew.filter(Duration::isPositive).isEmpty()) {
                return absolute;
            }
            return deadline(id.getClaim("exp"), Kind.REFRESH);
        }
        var token = deadline(id.getClaim("exp"), Kind.FIXED);
        if (absolute.isEmpty() || token.isEmpty()) {
            return absolute.or(() -> token);
        }
        return Optional.of(absolute.get().earlier(token.get()));
    }

    private static Optional<SessionExpiration> deadline(Object claim, Kind kind) {
        if (claim instanceof Number value && value.longValue() > 0 && value.longValue() <= 253402300799L) {
            return Optional.of(new SessionExpiration(Instant.ofEpochSecond(value.longValue()), kind));
        }
        return Optional.empty();
    }
}
