package io.github.mullet.admin.portal;

import io.quarkus.runtime.LaunchMode;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Named;
import lombok.Getter;
import org.eclipse.microprofile.config.inject.ConfigProperty;

/** Exposes application configuration to Facelets through the read-only app bean. */
@Named("app")
@Getter
@ApplicationScoped
public class ApplicationSettings {
    @ConfigProperty(name = "app.features.language-preferences", defaultValue = "true")
    boolean languagePreferences;

    @ConfigProperty(name = "app.features.navigation-preferences", defaultValue = "true")
    boolean navigationPreferences;

    @ConfigProperty(name = "app.features.appearance-preferences", defaultValue = "true")
    boolean appearancePreferences;

    @ConfigProperty(name = "app.features.theme-preferences", defaultValue = "false")
    boolean themePreferences;

    @ConfigProperty(name = "app.features.date-time-preferences", defaultValue = "true")
    boolean dateTimePreferences;

    @ConfigProperty(name = "app.name")
    String name;

    @ConfigProperty(name = "app.version")
    String version;

    @ConfigProperty(name = "app.logo")
    String logo;

    @ConfigProperty(name = "app.favicon")
    String favicon;

    @ConfigProperty(name = "app.layout.configurator-enabled")
    boolean configuratorEnabled;

    /** Keep all entry points hidden when the application offers no editable preferences. */
    public boolean isConfiguratorEnabled() {
        return configuratorEnabled && (languagePreferences || dateTimePreferences
                || navigationPreferences || appearancePreferences || themePreferences);
    }

    @ConfigProperty(name = "app.features.error-previews")
    boolean errorPreviews;

    @ConfigProperty(name = "app.features.messages")
    boolean messages;

    @ConfigProperty(name = "app.features.notifications")
    boolean notifications;

    /** Display label only. Quarkus enforces the configured authentication mechanism. */
    @ConfigProperty(name = "app.auth.mode", defaultValue = "guest")
    String authMode;

    @ConfigProperty(name = "app.features.profile")
    boolean profile;

    public boolean isDevelopment() {
        return LaunchMode.current() == LaunchMode.DEVELOPMENT;
    }
}
