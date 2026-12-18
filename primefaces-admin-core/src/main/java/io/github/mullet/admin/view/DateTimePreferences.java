package io.github.mullet.admin.view;

import java.io.Serial;
import java.util.Optional;

import org.eclipse.microprofile.config.inject.ConfigProperty;

import jakarta.annotation.PostConstruct;
import jakarta.enterprise.context.SessionScoped;
import jakarta.inject.Named;

/** Session formatting service. Each editor owns a separate DateTimeSettings draft. */
@Named
@SessionScoped
public class DateTimePreferences extends DateTimeSettings {
    @Serial
    private static final long serialVersionUID = 1L;

    @ConfigProperty(name = "app.preferences.date-pattern")
    Optional<String> defaultDatePattern;

    @ConfigProperty(name = "app.preferences.time-pattern")
    Optional<String> defaultTimePattern;

    /** Apply application defaults even when a browser never runs the synchronization script. */
    @PostConstruct
    void initialize() {
        readSettings(defaultSettings());
    }

    String defaultSettings() {
        var options = new DateTimeSettings();
        options.restore(getBrowserZone(), null);
        defaultDatePattern.ifPresent(pattern -> {
            options.setDatePattern(pattern);
            options.setDateStyle("custom");
        });
        defaultTimePattern.ifPresent(pattern -> {
            options.setTimePattern(pattern);
            options.setClock("custom");
        });
        if (!options.hasValidPatterns()) {
            throw new IllegalArgumentException("Check app.preferences.date-pattern and app.preferences.time-pattern");
        }
        return options.getSettings();
    }
}
