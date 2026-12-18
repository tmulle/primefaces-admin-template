package io.github.mullet.admin.view;

import java.io.Serial;
import java.io.Serializable;
import java.io.StringReader;
import java.util.List;
import java.util.Objects;
import java.util.Set;

import io.quarkus.security.identity.SecurityIdentity;
import jakarta.annotation.PostConstruct;
import jakarta.enterprise.context.SessionScoped;
import jakarta.inject.Inject;
import jakarta.inject.Named;
import jakarta.json.Json;
import lombok.Getter;
import org.eclipse.microprofile.config.inject.ConfigProperty;

/** Owns committed settings. A view may edit a copy without changing other tabs or the session. */
@Named
@SessionScoped
public class AdminPreferences implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private static final int MAX_THEME_LENGTH = 16384;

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
    UserPreferencesStore store;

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
                .dateTime(clock.defaultSettings())
                .menuMode(menuMode)
                .preset("").theme("{}").build();
    }

    private String principal() {
        return identity.isAnonymous() ? null : Objects.requireNonNull(identity.getPrincipal().getName(), "Missing principal name");
    }

    public boolean isBrowserStore() {
        return identity.isAnonymous();
    }

    public String getProviderName() {
        return store.getProviderName();
    }

    public boolean isReady() {
        return initialized && Objects.equals(owner, principal());
    }

    /** Restore exactly once per session or identity change. Never trust a client-supplied user ID. */
    synchronized void restore(String zone, UserPreferences local) {
        String account = principal();
        clock.restore(zone, null);
        if (!isReady()) {
            UserPreferences candidate = account == null ? local : store.load(account).orElse(null);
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
            store.save(owner, next);
        }
        publish(next);
    }

    /** Merge only the quick switch into the committed theme. The Faces view may have an unrelated draft. */
    synchronized void switchScheme(String scheme) {
        if (!"light".equals(scheme) && !"dark".equals(scheme)) {
            throw new IllegalArgumentException("Expected light or dark");
        }
        try (var reader = Json.createReader(new StringReader(saved.getTheme()))) {
            String theme = Json.createObjectBuilder(reader.readObject()).add("scheme", scheme).build().toString();
            if (theme.length() > MAX_THEME_LENGTH) {
                throw new IllegalArgumentException("Theme exceeds the preference size limit");
            }
            commit(saved.toBuilder().theme(theme).build());
        }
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
        options.restore(clock.getBrowserZone(), value.getDateTime() == null ? fallback.getDateTime() : value.getDateTime());
        String language = i18n.getLanguages().containsValue(value.getLanguageTag())
                ? value.getLanguageTag() : fallback.getLanguageTag();
        return UserPreferences.builder().languageTag(language).dateTime(options.getSettings())
                .menuMode(choice(value.getMenuMode(), fallback.getMenuMode(), "horizontal", "static", "overlay", "popup"))
                .preset(value.getPreset() != null && presets.contains(value.getPreset()) ? value.getPreset() : "")
                .theme(value.getTheme() != null && value.getTheme().length() <= MAX_THEME_LENGTH ? value.getTheme() : "{}")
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
