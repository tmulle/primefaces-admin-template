package io.github.mullet.admin.view;

import static org.junit.jupiter.api.Assertions.*;

import java.time.Instant;
import java.time.ZoneId;
import java.util.Optional;

import org.junit.jupiter.api.Test;

class DateTimePreferencesTest {
    private final DateTimePreferences preferences = new DateTimePreferences();

    @Test
    void regionalSummaryReflectsEachActivePreference() {
        preferences.restore("Europe/Madrid", null);
        assertEquals("dtLocale", preferences.getFormatLabelKey());
        for (String settings : java.util.List.of(
                "utc|UTC|default|default|false|true",
                "browser|UTC|short|default|false|true",
                "browser|UTC|default|iso|false|true",
                "browser|UTC|default|default|true|true",
                "browser|UTC|default|default|false|false")) {
            preferences.readSettings(settings);
            assertEquals("dtPattern", preferences.getFormatLabelKey(), settings);
        }
        preferences.readSettings("custom|Europe/Madrid|iso|iso|true|false");
        assertEquals("dtIso", preferences.getFormatLabelKey());
        preferences.reset();
        assertEquals("dtLocale", preferences.getFormatLabelKey());
    }

    @Test
    void isoPreferencesRoundTripAndUseTheOffsetAtTheInstant() {
        var settings = new DateTimeSettings();
        settings.readSettings("utc|UTC|iso|iso|false|true");
        var instant = Instant.parse("2026-07-12T16:45:05.123Z");
        assertEquals("utc|UTC|iso|iso|false|true", settings.getSettings());
        assertEquals("2026-07-12T16:45:05Z", settings.format(instant));
        assertEquals("2026-07-12", settings.formatForView(instant, "date", null, null, null, null));
        assertEquals("22:15:05+05:30", settings.formatForView(instant, "time", "Asia/Kolkata", null, null, false));
        assertEquals("2026-07-12T12:45:05-04:00", settings.formatForView(instant, "both", "America/New_York", null, null, false));
        assertEquals("12/07/2026 16:45:05Z", settings.formatTimestamp(instant, "both", null, null, null, null, "dd/MM/yyyy", null));
        assertEquals("2026-07-12 16.45", settings.formatTimestamp(instant, "both", null, null, null, false, null, "HH.mm"));
    }

    @Test
    void applicationPatternsApplyBeforeBrowserSynchronization() {
        preferences.defaultDatePattern = Optional.of("yyyy-MM-dd");
        preferences.defaultTimePattern = Optional.of("HH:mm:ss");
        preferences.initialize();
        assertEquals("2026-07-12 16:45:05 · UTC", preferences.format(Instant.parse("2026-07-12T16:45:05Z")));
        preferences.defaultDatePattern = Optional.of("yyyy-mm-dd");
        assertThrows(IllegalArgumentException.class, preferences::initialize);
    }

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

    @Test
    void patternsRoundTripAndAttributesOverrideOnlyTheirOwnField() {
        var instant = Instant.parse("2026-07-12T16:45:05Z");
        String saved = "custom|America/New_York|custom|custom|false|false|dd/MM/yyyy|HH:mm:ss";
        preferences.restore("UTC", saved);
        assertEquals(saved, preferences.getSettings());
        assertEquals("12/07/2026 12:45:05", preferences.format(instant));
        assertEquals("2026-07-12 16:45:05", preferences.formatTimestamp(instant, "both", "UTC",
                null, null, null, "yyyy-MM-dd", null));
        assertEquals("12/07/2026 12.45", preferences.formatTimestamp(instant, "both", null,
                null, null, null, null, "HH.mm"));
        assertEquals("12:45:05", preferences.formatForView(instant, "time", null, null, null, null));
        assertEquals("12/07/2026", preferences.formatForView(instant, "date", null, null, null, null));
        assertEquals(saved, preferences.getSettings());
        preferences.reset();
        assertEquals("browser|UTC|default|default|false|true", preferences.getSettings());
    }

    @Test
    void rejectsMalformedAndCrossFieldPatterns() {
        for (String invalid : new String[] {"", "yyyy-mm-dd", "YYYY-MM-dd", "MMMMM", "y".repeat(100), "dd|MM"}) {
            preferences.readSettings("utc|UTC|custom|24|false|false|" + invalid + "|");
            assertEquals("default", preferences.getDateStyle());
        }
        preferences.setClock("custom");
        preferences.setTimePattern("HH:MM");
        assertFalse(preferences.hasValidPatterns());
        preferences.setTimePattern("hh:mm a");
        assertTrue(preferences.hasValidPatterns());
        assertThrows(IllegalArgumentException.class, () -> preferences.formatTimestamp(
                Instant.EPOCH, "date", null, null, null, null, "HH:mm", null));
    }
}
