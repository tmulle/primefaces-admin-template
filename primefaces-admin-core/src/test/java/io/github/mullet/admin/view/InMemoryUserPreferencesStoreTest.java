package io.github.mullet.admin.view;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;

class InMemoryUserPreferencesStoreTest {
    private final UserPreferences english = UserPreferences.builder().languageTag("en-US").build();
    private final UserPreferences spanish = UserPreferences.builder().languageTag("es-ES").build();

    @Test
    void evictsLeastRecentlyAccessedAccount() {
        var store = new InMemoryUserPreferencesStore(2, Duration.ofDays(1));
        store.save("alex", spanish);
        store.save("samantha", english);
        assertEquals(spanish, store.load("alex").orElseThrow());
        store.save("jordan", english);
        assertTrue(store.load("samantha").isEmpty());
        assertEquals(spanish, store.load("alex").orElseThrow());
        assertEquals(english, store.load("jordan").orElseThrow());
    }

    @Test
    void readingRenewsOnlyThatAccountsExpiry() {
        var clock = new TestClock();
        var store = new InMemoryUserPreferencesStore(2, Duration.ofMinutes(10), clock);
        store.save("alex", english);
        store.save("samantha", spanish);
        clock.now = clock.now.plusSeconds(300);
        assertEquals(english, store.load("alex").orElseThrow());
        clock.now = clock.now.plusSeconds(300);
        assertTrue(store.load("samantha").isEmpty());
        assertEquals(english, store.load("alex").orElseThrow());
        clock.now = clock.now.plusSeconds(600);
        assertTrue(store.load("alex").isEmpty());
    }

    @Test
    void rejectsInvalidLimits() {
        assertThrows(IllegalArgumentException.class, () -> new InMemoryUserPreferencesStore(0, Duration.ofDays(1)));
        assertThrows(IllegalArgumentException.class, () -> new InMemoryUserPreferencesStore(1, Duration.ZERO));
    }

    private static final class TestClock extends Clock {
        private Instant now = Instant.EPOCH;

        @Override
        public Instant instant() {
            return now;
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return Clock.fixed(now, zone);
        }
    }
}
