package io.github.mullet.admin.view;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.Duration;

import org.junit.jupiter.api.Test;

class SessionSettingsTest {
    private final SessionSettings settings = new SessionSettings();

    @Test
    void warningMustLeaveTimeForActivity() {
        settings.idleEnabled = true;
        settings.idleTimeout = Duration.ofMinutes(2);
        settings.warningDuration = Duration.ofMinutes(2);
        assertThrows(IllegalArgumentException.class, settings::validate);
        settings.idleTimeout = Duration.ofMinutes(15);
        settings.validate();
        assertEquals(900, settings.getIdleSeconds());
    }

    @Test
    void disablingIdlePreservesServerExpiryWarning() {
        settings.warningDuration = Duration.ofMillis(500);
        assertThrows(IllegalArgumentException.class, settings::validate);
        settings.warningDuration = Duration.ofSeconds(30);
        settings.validate();
        assertEquals(0, settings.getIdleSeconds());
        assertEquals(30, settings.getWarningSeconds());
    }
}
