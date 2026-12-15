package io.github.mullet.admin.view;

import static org.junit.jupiter.api.Assertions.*;

import java.time.Instant;
import java.time.ZoneId;

import org.junit.jupiter.api.Test;

class DateTimePreferencesTest {
    private final DateTimePreferences preferences = new DateTimePreferences();

    @Test
    void browserDetectionTracksChangesWithoutReplacingAnExplicitChoice() {
        assertEquals(ZoneId.of("UTC"), preferences.getZoneId());
        preferences.restore("America/New_York", null);
        assertEquals("America/New_York", preferences.getTimeZone().getID());
        preferences.setMode("utc");
        preferences.restore("Europe/Madrid", null);
        assertEquals("UTC", preferences.getTimeZone().getID());
        preferences.reset();
        assertEquals("Europe/Madrid", preferences.getZoneId().getId());
    }

    @Test
    void invalidStoredPreferencesFallBackAsAUnit() {
        preferences.restore("Invalid", "custom|Europe/Madrid|invalid|24|true|false");
        assertEquals("browser|UTC|default|default|false|true", preferences.getSettings());
        var other = new DateTimePreferences();
        other.restore("Europe/Madrid", "custom|Unknown|short|12|true|false");
        assertEquals("Europe/Madrid", other.getZoneId().getId());
    }

    @Test
    void customZonesApplyDaylightSavingAtTheInstantAndRespectOverrides() {
        preferences.restore("UTC", "custom|America/New_York|long|24|true|false");
        var winter = Instant.parse("2026-01-12T16:45:05Z");
        var summer = Instant.parse("2026-07-12T16:45:05Z");
        assertEquals("11:45:05", preferences.formatForView(winter, "time", null, null, null, null));
        assertEquals("12:45:05", preferences.formatForView(summer, "time", null, null, null, null));
        assertEquals("16:45 · UTC", preferences.formatForView(summer, "time", "UTC", null, false, true));
        assertEquals("custom|America/New_York|long|24|true|false", preferences.getSettings());
        assertTrue(preferences.format(summer).endsWith("12:45:05"));
        assertEquals("", preferences.format(null));
    }
}
