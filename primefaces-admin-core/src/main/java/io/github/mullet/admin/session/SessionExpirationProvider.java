package io.github.mullet.admin.session;

import java.time.Instant;
import java.util.Optional;

/** Supply the current authentication deadline, if known. The servlet limit applies independently. */
@FunctionalInterface
public interface SessionExpirationProvider {
    Optional<SessionExpiration> expiration(Instant now);
}
