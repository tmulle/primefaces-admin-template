package io.github.mullet.admin.view;

import java.io.IOException;
import java.util.Optional;
import java.util.UUID;

import io.quarkus.security.identity.SecurityIdentity;
import io.quarkus.vertx.http.runtime.security.FormAuthenticationMechanism;
import jakarta.faces.context.FacesContext;
import jakarta.inject.Inject;
import lombok.Getter;
import org.eclipse.microprofile.config.inject.ConfigProperty;

/** Adapts the current Quarkus identity for the account menu. A public portal needs no login provider. */
public abstract class CurrentUser {
    @Inject
    SecurityIdentity identity;

    @Getter
    @ConfigProperty(name = "quarkus.http.auth.form.enabled", defaultValue = "false")
    boolean formLogin;

    @Inject
    @ConfigProperty(name = "app.auth.login-page")
    Optional<String> loginPage;

    @Inject
    @ConfigProperty(name = "app.auth.logout-path")
    Optional<String> logoutPath;

    /** A protected Faces outcome lets the configured provider initiate authentication. */
    public String getLoginOutcome() {
        return loginPage.orElse(formLogin ? "/login" : null);
    }

    public boolean isLoginAvailable() {
        return isGuest() && getLoginOutcome() != null;
    }

    public boolean isLogoutAvailable() {
        return isAuthenticated() && (formLogin || logoutPath.isPresent());
    }

    /** Share activity only among tabs in this session, without exposing the session cookie. */
    public String getActivityChannel() {
        var session = FacesContext.getCurrentInstance().getExternalContext().getSessionMap();
        return (String) session.computeIfAbsent(CurrentUser.class.getName() + ".activity", key -> UUID.randomUUID().toString());
    }

    public String renew() {
        if (isAuthenticated()) {
            return null;
        }
        return (isLoginAvailable() ? getLoginOutcome() : "/index") + "?faces-redirect=true";
    }

    public boolean isAdmin() {
        return hasRole("admin");
    }

    public boolean hasRole(String role) {
        return identity.hasRole(role);
    }

    public boolean isAuthenticated() {
        return !isGuest();
    }

    public boolean isGuest() {
        return identity.isAnonymous();
    }

    public String getUsername() {
        return isGuest() ? I18n.text("guest") : identity.getPrincipal().getName();
    }

    public String getDisplayName() {
        return getUsername();
    }

    public String getTitle() {
        if (isGuest()) {
            return I18n.text("anonymous");
        }
        return isAdmin() ? I18n.text("admin") : I18n.text("member");
    }

    /** A null URL selects the default account icon in the top bar. */
    public String getAvatarUrl() {
        return null;
    }

    /** End the local Faces session before following an optional provider logout endpoint. */
    public String logout() throws IOException {
        if (isLogoutAvailable()) {
            var external = FacesContext.getCurrentInstance().getExternalContext();
            if (formLogin) {
                FormAuthenticationMechanism.logout(identity);
            }
            external.invalidateSession();
            if (logoutPath.isPresent()) {
                external.redirect(external.getRequestContextPath() + logoutPath.get());
                return null;
            }
        }
        return "/index?faces-redirect=true";
    }
}
