package io.github.mullet.admin.view;

import java.time.Duration;

import org.eclipse.microprofile.config.inject.ConfigProperty;

import jakarta.annotation.PostConstruct;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Named;
import lombok.Getter;

/** Browser inactivity and server session expiry have independent deadlines. */
@Named
@ApplicationScoped
@Getter
public class SessionSettings {
    @ConfigProperty(name = "app.session.idle-enabled", defaultValue = "true")
    boolean idleEnabled;

    @ConfigProperty(name = "app.session.idle-timeout", defaultValue = "15M")
    Duration idleTimeout;

    @ConfigProperty(name = "app.session.warning-duration", defaultValue = "1M")
    Duration warningDuration;

    @ConfigProperty(name = "app.session.auto-logout", defaultValue = "true")
    boolean autoLogout;

    @ConfigProperty(name = "app.session.sync-tabs", defaultValue = "true")
    boolean syncTabs;

    @ConfigProperty(name = "app.session.expiration-enabled", defaultValue = "true")
    boolean expirationEnabled;

    @PostConstruct
    void validate() {
        if (warningDuration.getSeconds() < 1) {
            throw new IllegalArgumentException("app.session.warning-duration must be at least one second");
        }
        if (idleEnabled && idleTimeout.getSeconds() <= warningDuration.getSeconds()) {
            throw new IllegalArgumentException("app.session.idle-timeout must exceed app.session.warning-duration");
        }
    }

    public long getIdleSeconds() {
        return idleEnabled ? idleTimeout.getSeconds() : 0;
    }

    public long getWarningSeconds() {
        return warningDuration.getSeconds();
    }
}
