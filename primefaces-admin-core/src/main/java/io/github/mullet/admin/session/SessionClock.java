package io.github.mullet.admin.session;

import java.time.Instant;
import java.util.Optional;

import io.github.mullet.admin.view.SessionSettings;

import io.quarkus.security.identity.SecurityIdentity;
import jakarta.enterprise.context.RequestScoped;
import jakarta.faces.context.FacesContext;
import jakarta.inject.Inject;
import jakarta.inject.Named;
import jakarta.servlet.http.HttpSession;

/** Publish server-relative timing so an incorrect workstation clock cannot shift the warning. */
@Named
@RequestScoped
public class SessionClock {
    @Inject
    SessionExpirationProvider provider;

    @Inject
    SessionSettings settings;

    @Inject
    SecurityIdentity identity;

    public String getSnapshot() {
        if (!settings.isExpirationEnabled() || identity.isAnonymous()) {
            return "";
        }
        var session = (HttpSession) FacesContext.getCurrentInstance().getExternalContext().getSession(false);
        Instant now = Instant.now();
        int seconds = session == null ? 0 : session.getMaxInactiveInterval();
        // Keep the authentication deadline visible even when the servlet timeout wins.
        var authentication = provider.expiration(now);
        String details = authentication.map(value -> value.at().toEpochMilli() + "," + value.kind()).orElse(",");
        return earliest(now, seconds, authentication)
                .map(deadline -> now.toEpochMilli() + "," + deadline.at().toEpochMilli() + "," + deadline.kind() + "," + details)
                .orElse("");
    }

    static Optional<SessionExpiration> earliest(Instant now, int seconds, Optional<SessionExpiration> authentication) {
        if (seconds <= 0) {
            return authentication;
        }
        var servlet = new SessionExpiration(now.plusSeconds(seconds), SessionExpiration.Kind.RENEWABLE);
        return Optional.of(authentication.map(servlet::earlier).orElse(servlet));
    }

    /** Re-evaluate after authentication on each render, including requests without component updates. */
    public void beforeRender() {
        var context = FacesContext.getCurrentInstance();
        if (context.getPartialViewContext().isAjaxRequest() && !identity.isAnonymous()) {
            context.getExternalContext().setResponseHeader("X-Session-Clock", getSnapshot());
        }
    }
}
