package io.github.mullet.admin.portal;

import io.github.mullet.admin.view.CurrentUser;
import io.quarkus.runtime.LaunchMode;
import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Named;
import org.eclipse.microprofile.config.ConfigProvider;

/** Customize the account menu here without changing the shared authentication lifecycle. */
@Named("currentUser")
@RequestScoped
public class PortalUser extends CurrentUser {
    public boolean isEitherRole() {
        return isAdmin() || hasRole("user");
    }

    public boolean isBothRoles() {
        return isAdmin() && hasRole("user");
    }

    public boolean isDevelopment() {
        return LaunchMode.current() == LaunchMode.DEVELOPMENT;
    }

    /** Read only public examples from the demo profile, never credentials from an identity store. */
    public String samplePassword(String username) {
        if (!isDevelopment() || !isFormLogin()) {
            return "";
        }
        return ConfigProvider.getConfig().getOptionalValue("app.demo.login." + username, String.class).orElse("");
    }

    @Override
    public String getDisplayName() {
        if (isDevelopment() && isAuthenticated() && "alex".equals(getUsername())) {
            return "Alex Reed";
        }
        if (isDevelopment() && isAuthenticated() && "jordan".equals(getUsername())) {
            return "Jordan Lee";
        }
        return isDemoUser() ? "Samantha Rivera" : getUsername();
    }

    private boolean isDemoUser() {
        return isDevelopment() && !isGuest() && "samantha".equals(getUsername());
    }
}
