package io.github.mullet.admin.session;

import java.time.Instant;

/** A refresh opportunity is distinct from a deadline that requires a new login. */
public record SessionExpiration(Instant at, Kind kind) {
    public enum Kind {
        RENEWABLE, REFRESH, FIXED
    }

    public SessionExpiration earlier(SessionExpiration other) {
        if (at.equals(other.at)) {
            return kind == Kind.FIXED ? this : other;
        }
        return at.isBefore(other.at) ? this : other;
    }
}
