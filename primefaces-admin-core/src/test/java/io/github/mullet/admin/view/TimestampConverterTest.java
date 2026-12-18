package io.github.mullet.admin.view;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.OffsetTime;
import java.time.ZonedDateTime;
import java.util.Date;
import java.util.GregorianCalendar;

import org.junit.jupiter.api.Test;

class TimestampConverterTest {
    private static final Instant MOMENT = Instant.parse("2026-07-12T16:45:05Z");

    @Test
    void absoluteInputsPreserveTheInstantRegardlessOfSourceZone() {
        var zoned = ZonedDateTime.parse("2026-07-12T12:45:05-04:00[America/New_York]");
        for (Object value : new Object[] {MOMENT, zoned, OffsetDateTime.parse("2026-07-12T18:45:05+02:00"),
                Date.from(MOMENT), GregorianCalendar.from(zoned), java.sql.Timestamp.from(MOMENT)}) {
            assertEquals(MOMENT, TimestampConverter.toInstant(value, "Asia/Tokyo"));
        }
        assertNull(TimestampConverter.toInstant(null, null));
    }

    @Test
    void localValuesRequireAnUnambiguousSourceZone() {
        var local = LocalDateTime.parse("2026-07-12T12:45:05");
        assertEquals(MOMENT, TimestampConverter.toInstant(local, "America/New_York"));
        assertThrows(IllegalArgumentException.class, () -> TimestampConverter.toInstant(local, null));
        for (String transition : new String[] {"2026-03-08T02:30", "2026-11-01T01:30"}) {
            assertThrows(IllegalArgumentException.class, () ->
                    TimestampConverter.toInstant(LocalDateTime.parse(transition), "America/New_York"));
        }
    }

    @Test
    void partialValuesCannotIdentifyAMoment() {
        for (Object value : new Object[] {LocalDate.EPOCH, LocalTime.NOON, OffsetTime.parse("12:00Z"),
                java.sql.Date.valueOf("2026-07-12"), java.sql.Time.valueOf("12:00:00")}) {
            assertThrows(IllegalArgumentException.class, () -> TimestampConverter.toInstant(value, "UTC"));
        }
    }
}
