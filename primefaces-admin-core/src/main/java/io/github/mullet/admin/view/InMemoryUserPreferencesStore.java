package io.github.mullet.admin.view;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Optional;

import jakarta.annotation.Priority;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.inject.Reserve;
import jakarta.inject.Inject;

import org.eclipse.microprofile.config.inject.ConfigProperty;

/**
 * Single-instance default for signed-in accounts. Access order lets us discard
 * inactive accounts and enforce a size limit without a background maintenance job.
 */
@Priority(0)
@Reserve
@ApplicationScoped
public class InMemoryUserPreferencesStore implements UserPreferencesStore {
    private record Entry(UserPreferences value, Instant accessed) {}

    private final LinkedHashMap<String, Entry> entries = new LinkedHashMap<>(16, 0.75f, true);
    private final int maxEntries;
    private final Duration expiry;
    private final Clock clock;

    @Inject
    public InMemoryUserPreferencesStore(
            @ConfigProperty(name = "app.preferences.max-entries", defaultValue = "1000") int maxEntries,
            @ConfigProperty(name = "app.preferences.expire-after-access", defaultValue = "P7D") Duration expiry) {
        this(maxEntries, expiry, Clock.systemUTC());
    }

    InMemoryUserPreferencesStore(int maxEntries, Duration expiry, Clock clock) {
        if (maxEntries < 1 || expiry.isNegative() || expiry.isZero()) {
            throw new IllegalArgumentException("Preference capacity and expiration must be positive");
        }
        this.maxEntries = maxEntries;
        this.expiry = expiry;
        this.clock = clock;
    }

    @Override
    public synchronized Optional<UserPreferences> load(String principal) {
        Instant now = clock.instant();
        expire(now);
        Entry entry = entries.get(principal);
        if (entry == null) {
            return Optional.empty();
        }
        entries.put(principal, new Entry(entry.value(), now));
        return Optional.of(entry.value());
    }

    @Override
    public synchronized void save(String principal, UserPreferences preferences) {
        Instant now = clock.instant();
        expire(now);
        entries.put(principal, new Entry(preferences, now));
        if (entries.size() > maxEntries) {
            entries.pollFirstEntry();
        }
    }

    private void expire(Instant now) {
        Instant cutoff = now.minus(expiry);
        while (!entries.isEmpty() && !entries.firstEntry().getValue().accessed().isAfter(cutoff)) {
            entries.pollFirstEntry();
        }
    }
}
