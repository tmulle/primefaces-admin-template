package io.github.mullet.admin.view;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;
import java.util.Objects;
import java.util.Set;

import io.quarkus.security.identity.SecurityIdentity;
import jakarta.annotation.PostConstruct;
import jakarta.enterprise.context.SessionScoped;
import jakarta.enterprise.inject.Instance;
import jakarta.inject.Inject;
import jakarta.inject.Named;
import lombok.Getter;
import org.eclipse.microprofile.config.inject.ConfigProperty;

/** Owns committed settings. A view may edit a copy without changing other tabs or the session. */
@Named
@SessionScoped
public class AdminPreferences implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @ConfigProperty(name = "app.layout.menu-mode", defaultValue = "horizontal")
    String menuMode;

    @ConfigProperty(name = "app.theme.presets", defaultValue = "aura,lara,nora,material,metal,glass")
    List<String> presets;

    @Inject
    DateTimePreferences clock;
    @Inject
    I18n i18n;
    @Inject
    SecurityIdentity identity;
    @Inject
    Instance<UserPreferencesStore> stores;

    @Getter
    private UserPreferences saved;
    private String owner;
    private boolean initialized;

    @PostConstruct
    void initialize() {
        saved = defaults();
    }

    private UserPreferences defaults() {
        return UserPreferences.builder()
                .languageTag(i18n.getBrowserLocale().toLanguageTag())
                .dateTime(clock.getSettings())
                .menuMode(menuMode)
                .preset("").theme("{}").build();
    }

    private String principal() {
        return identity.isAnonymous() || stores.isUnsatisfied() ? null : identity.getPrincipal().getName();
    }

    public boolean isBrowserStore() {
        return principal() == null;
    }

    public boolean isReady() {
        return initialized && Objects.equals(owner, principal());
    }

    /** Restore exactly once per session or identity change. Never trust a client-supplied user ID. */
    synchronized void restore(String zone, UserPreferences local) {
        String account = principal();
        clock.restore(zone, null);
        if (!isReady()) {
            UserPreferences candidate = account == null ? local : stores.get().load(account).orElse(null);
            clock.reset();
            publish(candidate == null ? defaults() : normalize(candidate));
            owner = account;
            initialized = true;
        }
    }

    synchronized void commit(UserPreferences value) {
        if (!isReady()) {
            throw new IllegalStateException("Preferences must be loaded for the current identity");
        }
        UserPreferences next = normalize(value);
        if (owner != null) {
            stores.get().save(owner, next);
        }
        publish(next);
    }

    private void publish(UserPreferences value) {
        saved = value;
        clock.readSettings(saved.getDateTime());
        if (!i18n.getLanguageTag().equals(saved.getLanguageTag())) {
            i18n.setLanguageTag(saved.getLanguageTag());
        }
    }

    private UserPreferences normalize(UserPreferences value) {
        UserPreferences fallback = defaults();
        var options = new DateTimeSettings();
        options.restore(clock.getBrowserZone(), value.getDateTime());
        String language = i18n.getLanguages().containsValue(value.getLanguageTag())
                ? value.getLanguageTag() : fallback.getLanguageTag();
        return UserPreferences.builder().languageTag(language).dateTime(options.getSettings())
                .menuMode(choice(value.getMenuMode(), fallback.getMenuMode(), "horizontal", "static", "overlay", "popup"))
                .preset(value.getPreset() != null && presets.contains(value.getPreset()) ? value.getPreset() : "")
                .theme(value.getTheme() != null && value.getTheme().length() <= 16384 ? value.getTheme() : "{}")
                .build();
    }

    private static String choice(String value, String fallback, String... allowed) {
        return value != null && Set.of(allowed).contains(value) ? value : fallback;
    }

    public String getMenuMode() {
        return saved.getMenuMode();
    }

    public String getPresetNames() {
        return String.join(",", presets);
    }
}
