package io.github.mullet.admin.view;

import java.util.Optional;

/**
 * Implement as a CDI bean to persist authenticated users' settings. The server supplies
 * the principal name. A store may also use the current tenant when forming its key.
 * Return only after the write succeeds so a failed save leaves the active session intact.
 */
public interface UserPreferencesStore {
    /** A diagnostic label for applications that expose the active provider. */
    default String getProviderName() {
        return getClass().getSimpleName();
    }

    Optional<UserPreferences> load(String principal);

    void save(String principal, UserPreferences preferences);
}
